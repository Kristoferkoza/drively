from __future__ import annotations

import json
import logging
import urllib.error
import urllib.request
from dataclasses import dataclass
from email.utils import make_msgid, parseaddr
from smtplib import SMTPException, SMTPRecipientsRefused, SMTPSenderRefused

from django.core.mail import EmailMultiAlternatives
from django.core.mail.utils import DNS_NAME

from .email_suppression import record_smtp_recipient_refused

logger = logging.getLogger(__name__)

RESEND_ENDPOINT = "https://api.resend.com/emails"


REQUEST_TIMEOUT_SECONDS = 10


class EmailDeliveryError(Exception):
    """Account mail did not leave the building, and the caller must not pretend it did."""


class EmailSuppressedError(EmailDeliveryError):
    """The address is on the suppression list, not merely a busy channel.

    Its own class, because a caller answering differently for the two would turn suppression into an oracle for account existence.
    """


@dataclass(frozen=True)
class DeliveryOutcome:
    """What happened to one message. ``skipped`` is not a failure.

    ``retryable`` separates a busy provider from one that will never accept this, and ``rate_limited`` narrows it again because a spent daily quota deserves a longer wait than a brief outage.
    """

    delivered: bool
    skipped: bool = False
    message_id: str = ""
    error: str = ""
    retryable: bool = False
    rate_limited: bool = False


def message_id_domain(sender: str) -> str:
    """The domain a Message-ID is minted on: the sender's own.

    Django would mint it on a container hostname nobody owns, which a receiving server is right to distrust, and a sender with no address part falls back to the cached host name rather than resolving it per message.
    """
    _, at, domain = parseaddr(sender)[1].rpartition("@")
    return domain if at else str(DNS_NAME)


class EmailAdapter:
    """Anything that can take one message and report what happened to it."""

    def send(self, *, to: str, subject: str, body: str, html: str = "") -> DeliveryOutcome:
        raise NotImplementedError


class DisabledEmailAdapter(EmailAdapter):
    """No provider key configured, the product says so instead of pretending."""

    def __init__(self, reason: str):
        self.reason = reason

    def send(self, *, to: str, subject: str, body: str, html: str = "") -> DeliveryOutcome:
        return DeliveryOutcome(delivered=False, skipped=True, error=self.reason)


class SmtpEmailAdapter(EmailAdapter):
    """Django's own mail path, so the provider is configuration rather than code.

    No provider message id is available here, which is the price of not owning a client per vendor.
    """

    def __init__(self, sender: str):
        self._sender = sender
        self._message_id_domain = message_id_domain(sender)

    def send(self, *, to: str, subject: str, body: str, html: str = "") -> DeliveryOutcome:
        message_id = make_msgid(domain=self._message_id_domain)
        message = EmailMultiAlternatives(
            subject=subject,
            body=body,
            from_email=self._sender,
            to=[to],
            headers={"Message-ID": message_id},
        )
        if html:
            message.attach_alternative(html, "text/html")

        try:
            accepted = message.send(fail_silently=False)
        except SMTPRecipientsRefused as error:
            # "Not this address" splits into "not now" and "not ever" as on the
            # REST road, and only a permanent rejection joins the suppression
            # table: an unauthenticated caller can provoke a greylist at will.
            logger.warning("SMTP delivery refused the address: %s", type(error).__name__)
            if _is_permanent_smtp_rejection(error):
                record_smtp_recipient_refused(to)
            return DeliveryOutcome(
                delivered=False,
                error="Dostawca poczty odrzucił adres. Sprawdź, czy jest poprawny.",
                retryable=False,
            )
        except SMTPSenderRefused as error:
            # The relay rejected our own sender address, not the recipient's:
            # suppressing the recipient for a mistake in our configuration
            # would be a bug, not a bounce.
            logger.warning("SMTP delivery refused the address: %s", type(error).__name__)
            return DeliveryOutcome(
                delivered=False,
                error="Dostawca poczty odrzucił adres. Sprawdź, czy jest poprawny.",
                retryable=False,
            )
        except (SMTPException, OSError) as error:
            logger.warning("SMTP delivery failed: %s", type(error).__name__)
            # A relay that cannot be reached is the transient case by definition.
            return DeliveryOutcome(
                delivered=False,
                error="Nie udało się połączyć z dostawcą poczty.",
                retryable=True,
            )

        if not accepted:
            return DeliveryOutcome(
                delivered=False,
                error="Dostawca poczty nie przyjął wiadomości.",
            )
        # The relay gives no id back; the Message-ID the message went out
        # with is what a bounce or a support thread will quote.
        return DeliveryOutcome(delivered=True, message_id=message_id)


def _is_permanent_smtp_rejection(error: SMTPRecipientsRefused) -> bool:
    """Whether every refused recipient got a permanent (5xx) SMTP code.

    A 4xx is the relay asking to try again later rather than a dead address, so only a rejection with nothing below 500 counts as permanent.
    """

    codes = [code for code, _ in error.recipients.values()]
    return bool(codes) and all(isinstance(code, int) and code >= 500 for code in codes)


class ResendEmailAdapter(EmailAdapter):
    """Resend over its REST API (no SDK, no extra dependency)."""

    def __init__(self, api_key: str, sender: str):
        self._api_key = api_key
        self._sender = sender
        self._message_id_domain = message_id_domain(sender)

    def send(self, *, to: str, subject: str, body: str, html: str = "") -> DeliveryOutcome:
        message = {
            "from": self._sender,
            "to": [to],
            "subject": subject,
            "text": body,
            "headers": {"Message-ID": make_msgid(domain=self._message_id_domain)},
        }
        if html:
            message["html"] = html
        payload = json.dumps(message).encode("utf-8")
        request = urllib.request.Request(
            RESEND_ENDPOINT,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            # The request goes to the fixed Resend endpoint.
            with urllib.request.urlopen(  # noqa: S310
                request, timeout=REQUEST_TIMEOUT_SECONDS
            ) as response:
                data = json.loads(response.read().decode("utf-8") or "{}")
            return DeliveryOutcome(delivered=True, message_id=str(data.get("id", "")))
        except urllib.error.HTTPError as error:
            # A bare status does not say what to fix and the provider's error
            # name does, while unlike the body it cannot echo the recipient.
            return DeliveryOutcome(
                delivered=False,
                error=_describe_http_error(error),
                retryable=is_retryable_status(error.code),
                rate_limited=error.code == 429,
            )
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            logger.warning("Resend delivery failed: %s", type(error).__name__)
            return DeliveryOutcome(
                delivered=False,
                error="Nie udało się połączyć z dostawcą poczty.",
                retryable=True,
            )


def is_retryable_status(status_code: int) -> bool:
    """Whether a provider status means "not now" rather than "not ever".

    429 and 5xx become a delivered message on the next pass; the rest of the 4xx range is about this message, and waiting fixes none of it.
    """

    return status_code == 429 or status_code >= 500


def _describe_http_error(error) -> str:
    """Turn a provider rejection into something the school can act on."""
    if error.code == 403:
        return (
            "Dostawca odrzucił wiadomość (HTTP 403). Najczęstsza przyczyna: "
            "adres nadawcy spoza zweryfikowanej domeny albo tryb testowy, "
            "który wysyła wyłącznie na adres właściciela konta."
        )

    name = ""
    try:
        body = json.loads(error.read().decode("utf-8") or "{}")
        name = str(body.get("name", ""))
    except (ValueError, OSError):
        name = ""

    if name:
        return f"Dostawca odrzucił wiadomość (HTTP {error.code}, {name})."
    return f"Dostawca odrzucił wiadomość (HTTP {error.code})."
