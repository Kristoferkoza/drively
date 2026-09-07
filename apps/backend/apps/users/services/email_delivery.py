"""The one road out of the product for e-mail (L26-KOM-02, L26-KOM-06).

Notifications and account mail (address verification, password reset) used to
leave by two unrelated roads: this module for the first, ``django.core.mail``
for the second. Only the first one had a provider, so registration could report
success while the message it promised was never sent anywhere.

Everything now goes through one ``EmailAdapter``, and which adapter that is
comes from ``EMAIL_PROVIDER``. Four decisions worth stating, because each one
had a tempting alternative:

* **SMTP is the default road.** Every provider on the shortlist offers an SMTP
  relay, so ``SmtpEmailAdapter`` over ``django.core.mail`` makes the choice of
  provider five environment variables rather than a diff. The comparison behind
  that is in ``docs/backlog/komunikacja/kom-06-wybor-dostawcy-poczty.md``.
* **The provider still sits behind an adapter.** Resend was the owner's choice
  for the notification queue (2026-07-26, question 11) and keeps its REST
  adapter, because the seam is what keeps the decision reversible.
* **No new dependency.** Resend is a plain REST endpoint, so this uses
  ``urllib`` from the standard library. An SDK would install third-party code
  for what is one POST, and would tie the module to one vendor more tightly
  than the adapter it lives behind.
* **Not configured means skipped for a notification and failed for account
  mail.** A school with no provider has nothing broken, and the row records
  *why* it was skipped. A registration in the same state is broken, so
  ``EmailDeliveryError`` reaches the caller and the user hears about it.

The key never reaches the code, the logs or a test: it is read from the
environment at send time and only its absence is ever reported.

One guard exists for a mistake that is easy to make and expensive to undo: the
demo seed creates dozens of accounts on a domain nobody reads. Sending to them
would produce a burst of bounces, and a new sending domain that starts with
bounces gets its reputation ruined before it sends its first real message. Those
addresses are therefore skipped, not attempted.
"""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import timedelta
from email.utils import make_msgid, parseaddr
from smtplib import SMTPException, SMTPRecipientsRefused, SMTPSenderRefused

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import EmailMultiAlternatives
from django.core.mail.utils import DNS_NAME
from django.db.models import Q
from django.utils import timezone

from apps.common.brand import DEMO_EMAIL_DOMAIN

from ..models.notifications import (
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
)
from .email_content import build_notification_email
from .email_suppression import is_suppressed, record_smtp_recipient_refused

logger = logging.getLogger(__name__)

RESEND_ENDPOINT = "https://api.resend.com/emails"
REQUEST_TIMEOUT_SECONDS = 10
# Settings validates `EMAIL_PROVIDER` against the same pair at boot. It cannot
# import this module (an app importing settings that imports the app), so the
# two values are spelled out in both places on purpose.
EMAIL_PROVIDER_SMTP = "smtp"
EMAIL_PROVIDER_RESEND = "resend"
# One pass processes a bounded slice so a backlog cannot turn a single run into
# an unbounded job. What is left waits for the next run, which is the correct
# behaviour for a queue.
DELIVERY_BATCH_SIZE = 50
# A provider that answers 429 or 500 is saying "not now", and treating that as
# "never" throws away a message nobody asked us to drop (L26-KOM-05). Each entry
# is how long to wait before the next attempt, so a message gets four tries
# spread over roughly an hour and then stops. The ticker drains this queue every
# five minutes, which is why the first wait is not shorter than that: a delay the
# ticker cannot observe is not a delay.
RETRY_DELAYS_MINUTES = (5, 15, 45)
MAX_DELIVERY_ATTEMPTS = len(RETRY_DELAYS_MINUTES) + 1
# A 429 caused by the provider's daily quota will not lift in 45 minutes: the
# short ladder above just burns three of the four tries inside the same
# exhausted day. This cause gets its own, much longer wait instead (owner
# decision, 2026-08-23, QA-MAIL-005): long enough to land past the provider's
# daily reset regardless of what time of day that reset falls on.
RATE_LIMIT_RETRY_DELAY_MINUTES = 24 * 60
# ponytail: the attempt counter lives in `metadata`, not in a column of its own.
# Nothing queries by it - the queue filters on status and `scheduled_at` - and a
# column would cost a migration for a number only its own row reads.
ATTEMPTS_KEY = "deliveryAttempts"
# Addresses that exist only in seeded demo data. Configurable because a
# deployment may seed something else, but never empty by default: the cost of
# forgetting is measured in sender reputation, not in a failed test.
DEFAULT_BLOCKED_DOMAINS = (DEMO_EMAIL_DOMAIN,)


class EmailDeliveryError(Exception):
    """Account mail did not leave the building, and the caller must not pretend it did."""


class EmailSuppressedError(EmailDeliveryError):
    """The address is on the suppression list, not merely a busy channel.

    A distinct class from the plain outage above (QA-MAIL-011): a caller that
    answers differently depending on which one it caught would turn "this
    specific address is suppressed" into an oracle for account existence,
    exactly the enumeration ``send_password_reset_message`` and
    ``send_email_verification_message`` are already built to avoid. Callers
    that need to preserve that neutrality catch this before the parent class.
    """


@dataclass(frozen=True)
class DeliveryOutcome:
    """What happened to one message. ``skipped`` is not a failure.

    ``retryable`` separates "the provider is busy" from "the provider will never
    accept this". Retrying a rejected address forever is spam with extra steps;
    dropping a message because the provider was rate limited loses a reminder
    the learner was promised.

    ``rate_limited`` narrows ``retryable`` further: a 5xx is the provider being
    briefly broken, a 429 is the provider's daily quota being spent, and the two
    do not deserve the same wait (see ``RATE_LIMIT_RETRY_DELAY_MINUTES``).
    """

    delivered: bool
    skipped: bool = False
    message_id: str = ""
    error: str = ""
    retryable: bool = False
    rate_limited: bool = False


def message_id_domain(sender: str) -> str:
    """The domain a Message-ID is minted on: the sender's own (QA-10).

    Left to Django, the id is minted on the host's DNS name, which inside a
    container is a random hostname nobody owns; a receiving server that checks
    the id against the sender is right to distrust it. The domain comes from
    the configured From address, so it is the verified sending domain by
    construction. A sender without an address part (a bare display name) falls
    back to Django's cached host name rather than to the stdlib default, which
    would resolve the host again for every message.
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

    Which server this reaches is ``EMAIL_BACKEND``: a real relay in production,
    the console in development, ``locmem`` under tests. The provider id of a
    message is not available here, which is the price of not owning a client
    per vendor.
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
            # The relay answered and said "not this address": the same "not
            # now" vs. "not ever" split the REST road already makes with
            # ``is_retryable_status``. Waiting does not fix a rejected address,
            # and QA-MAIL-011 folds a *permanent* rejection into the same
            # suppression table the Resend webhook writes to, so a later
            # switch to SMTP still remembers a dead address discovered here.
            # ``SMTPRecipientsRefused`` also fires for a transient 4xx (a
            # greylist, a momentarily full mailbox), and an unauthenticated
            # caller can trigger one against any address through registration
            # or password reset: suppressing on that would let one greylisted
            # attempt block a real address forever.
            logger.warning("SMTP delivery refused the address: %s", type(error).__name__)
            if _is_permanent_smtp_rejection(error):
                record_smtp_recipient_refused(to)
            return DeliveryOutcome(
                delivered=False,
                error="Serwer poczty odrzucił adres. Sprawdź, czy jest poprawny.",
                retryable=False,
            )
        except SMTPSenderRefused as error:
            # The relay rejected our own sender address, not the recipient's:
            # suppressing the recipient for a mistake in our configuration
            # would be a bug, not a bounce.
            logger.warning("SMTP delivery refused the address: %s", type(error).__name__)
            return DeliveryOutcome(
                delivered=False,
                error="Serwer poczty odrzucił adres. Sprawdź, czy jest poprawny.",
                retryable=False,
            )
        except (SMTPException, OSError) as error:
            logger.warning("SMTP delivery failed: %s", type(error).__name__)
            # A relay that cannot be reached is the transient case by definition.
            return DeliveryOutcome(
                delivered=False,
                error="Nie udało się połączyć z serwerem poczty.",
                retryable=True,
            )

        if not accepted:
            return DeliveryOutcome(
                delivered=False,
                error="Serwer poczty nie przyjął wiadomości.",
            )
        # The relay gives no id back; the Message-ID the message went out
        # with is what a bounce or a support thread will quote.
        return DeliveryOutcome(delivered=True, message_id=message_id)


def _is_permanent_smtp_rejection(error: SMTPRecipientsRefused) -> bool:
    """Whether every refused recipient got a permanent (5xx) SMTP code.

    ``error.recipients`` maps each refused address to ``(code, message)``. A
    4xx (greylisting, a momentarily full mailbox) is the relay asking to try
    again later, not a dead address, so only a rejection where nothing came
    back below 500 counts as the kind of "not this address, ever" QA-MAIL-011
    suppresses on.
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
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                data = json.loads(response.read().decode("utf-8") or "{}")
            return DeliveryOutcome(delivered=True, message_id=str(data.get("id", "")))
        except urllib.error.HTTPError as error:
            # A bare status does not say what to fix, that cost a real
            # debugging session. The provider's error *name* does say it
            # (validation_error, not_authorized...) and, unlike the message
            # body, cannot echo the recipient's address.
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

    429 is the provider asking us to slow down and 5xx is the provider being
    broken; both become a delivered message on the next pass. Everything else in
    the 4xx range is about this message - a rejected sender, an invalid address -
    and no amount of waiting fixes it.
    """

    return status_code == 429 or status_code >= 500


def blocked_domains() -> tuple[str, ...]:
    configured = getattr(settings, "NOTIFICATION_EMAIL_BLOCKED_DOMAINS", None)
    if configured is None:
        return DEFAULT_BLOCKED_DOMAINS
    return tuple(domain.strip().lower() for domain in configured if domain.strip())


def is_blocked_recipient(email: str) -> bool:
    domain = email.rsplit("@", 1)[-1].lower()
    return domain in blocked_domains()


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


def get_email_adapter(*, sender: str = "") -> EmailAdapter:
    """Pick the adapter from configuration, never from the caller.

    ``sender`` lets account mail keep its own From address (``no-reply@``)
    while notifications keep theirs; both have to live on the same verified
    domain, or the provider rejects them.
    """
    sender = (
        sender
        or getattr(settings, "NOTIFICATION_EMAIL_FROM", "")
        or getattr(settings, "DEFAULT_FROM_EMAIL", "")
    )
    if not sender:
        return DisabledEmailAdapter("Wysyłka e-mail nie jest skonfigurowana (brak adresu nadawcy).")

    provider = getattr(settings, "EMAIL_PROVIDER", EMAIL_PROVIDER_SMTP)
    if provider == EMAIL_PROVIDER_SMTP:
        return SmtpEmailAdapter(sender)
    if provider == EMAIL_PROVIDER_RESEND:
        api_key = getattr(settings, "RESEND_API_KEY", "")
        if not api_key:
            return DisabledEmailAdapter(
                "Wysyłka e-mail nie jest skonfigurowana (brak klucza dostawcy)."
            )
        return ResendEmailAdapter(api_key, sender)
    # Settings rejects an unknown value at boot. Reaching this means someone
    # assigned it at runtime, and falling back would hide exactly the mistake
    # this row exists to stop.
    raise ImproperlyConfigured(f"Unknown EMAIL_PROVIDER: {provider!r}")


def send_account_email(*, to: str, subject: str, body: str, html: str = "") -> None:
    """Send one message the account depends on, or raise.

    The notification queue can afford ``skipped``: nobody is blocked by a
    reminder that was not sent. An address verification link is the account, so
    every non-delivery here is an error the caller has to answer for, including
    a blocked demo-domain recipient: the guard applies to every road out of the
    product, not only the queue.
    """
    if is_blocked_recipient(to):
        raise EmailDeliveryError("Adres należy do danych demonstracyjnych, nie wysyłamy.")
    if is_suppressed(to):
        # QA-MAIL-011: an address that already bounced hard, was reported as
        # spam, or never confirmed delivery after repeated attempts does not
        # become deliverable by trying again with the same identical address.
        # A distinct exception class (not the plain outage below), so a caller
        # with an enumeration-safe response (password reset, e-mail
        # verification) can keep answering the same neutral message it
        # already gives for an address with no account at all.
        raise EmailSuppressedError(
            "Ten adres e-mail nie odbiera poczty (wcześniejsze odbicie lub zgłoszenie spamu)."
        )

    outcome = get_email_adapter(sender=getattr(settings, "DEFAULT_FROM_EMAIL", "")).send(
        to=to,
        subject=subject,
        body=body,
        html=html,
    )
    if not outcome.delivered:
        raise EmailDeliveryError(outcome.error or "Nie udało się wysłać wiadomości.")


def process_pending_email_deliveries(*, adapter: EmailAdapter | None = None) -> dict:
    """Drain the e-mail queue once and report what happened."""
    adapter = adapter or get_email_adapter()
    now = timezone.now()
    pending = list(
        UserNotificationDelivery.objects.filter(
            Q(scheduled_at__isnull=True) | Q(scheduled_at__lte=now),
            channel=UserNotificationDeliveryChannel.EMAIL,
            status=UserNotificationDeliveryStatus.PENDING,
        )
        .select_related("notification", "notification__user")
        .order_by("created_at", "id")[:DELIVERY_BATCH_SIZE]
    )

    counts = {"delivered": 0, "failed": 0, "skipped": 0, "retrying": 0}
    for delivery in pending:
        notification = delivery.notification
        recipient = notification.user.email
        if not recipient:
            _record(
                delivery,
                UserNotificationDeliveryStatus.SKIPPED,
                error="Odbiorca nie ma adresu e-mail.",
            )
            counts["skipped"] += 1
            continue

        if is_blocked_recipient(recipient):
            _record(
                delivery,
                UserNotificationDeliveryStatus.SKIPPED,
                error="Adres należy do danych demonstracyjnych, nie wysyłamy.",
            )
            counts["skipped"] += 1
            continue

        if is_suppressed(recipient):
            # QA-MAIL-011: a hard bounce, a complaint or a repeated soft
            # failure already recorded for this address. This is a different
            # reason than "no address" or "demo domain", and the row says so.
            _record(
                delivery,
                UserNotificationDeliveryStatus.SKIPPED,
                error="Adres jest na liście tłumień (wcześniejsze odbicie lub zgłoszenie spamu).",
            )
            counts["skipped"] += 1
            continue

        text, html = build_notification_email(notification)
        outcome = adapter.send(to=recipient, subject=notification.title, body=text, html=html)
        if outcome.delivered:
            _record(
                delivery,
                UserNotificationDeliveryStatus.DELIVERED,
                message_id=outcome.message_id,
            )
            counts["delivered"] += 1
        elif outcome.skipped:
            _record(
                delivery,
                UserNotificationDeliveryStatus.SKIPPED,
                error=outcome.error,
            )
            counts["skipped"] += 1
        elif _reschedule_if_transient(delivery, outcome):
            counts["retrying"] += 1
        else:
            counts["failed"] += 1

    # What the queue still holds after this pass: rows the batch cap left for
    # the next run, and rows waiting out a retry (the ones rescheduled just now
    # included). A report that only counted this pass's outcomes read "nothing
    # failed" while a message sat in its third wait, or while a backlog beyond
    # the batch waited unsent.
    remaining = UserNotificationDelivery.objects.filter(
        channel=UserNotificationDeliveryChannel.EMAIL,
        status=UserNotificationDeliveryStatus.PENDING,
    )
    counts["remaining"] = remaining.count()
    counts["waiting"] = remaining.filter(scheduled_at__gt=timezone.now()).count()
    return counts


def delivery_attempts(delivery) -> int:
    return int((delivery.metadata or {}).get(ATTEMPTS_KEY, 0))


def _reschedule_if_transient(delivery, outcome) -> bool:
    """Put a transient failure back in the queue, or end it with the reason why.

    Returns whether the message will be tried again. The row stays ``PENDING``
    between attempts on purpose: the queue is "what still has to go out", and a
    message waiting five minutes has not failed - it has not finished. The team
    sees the count and the last error either way, so a message stuck in retries
    is not a message that disappeared.
    """

    attempts = delivery_attempts(delivery) + 1
    metadata = dict(delivery.metadata or {})
    metadata[ATTEMPTS_KEY] = attempts

    if not outcome.retryable or attempts >= MAX_DELIVERY_ATTEMPTS:
        error = outcome.error
        if outcome.retryable:
            error = f"Nie udało się dostarczyć po {attempts} próbach. Ostatni błąd: {error}"
        _record(
            delivery,
            UserNotificationDeliveryStatus.FAILED,
            error=error,
            metadata=metadata,
        )
        return False

    wait = (
        RATE_LIMIT_RETRY_DELAY_MINUTES
        if outcome.rate_limited
        else RETRY_DELAYS_MINUTES[attempts - 1]
    )
    _record(
        delivery,
        UserNotificationDeliveryStatus.PENDING,
        error=(
            f"Próba {attempts} z {MAX_DELIVERY_ATTEMPTS} nieudana, ponowienie za "
            f"{_format_wait(wait)}. {outcome.error}"
        ),
        metadata=metadata,
        scheduled_at=timezone.now() + timedelta(minutes=wait),
    )
    return True


def _format_wait(minutes: int) -> str:
    """Minutes for a short wait, hours for one that spans the provider's day."""
    if minutes >= 60 and minutes % 60 == 0:
        return f"{minutes // 60} godz."
    return f"{minutes} min"


def _record(
    delivery,
    status,
    *,
    message_id: str = "",
    error: str = "",
    metadata: dict | None = None,
    scheduled_at=None,
) -> None:
    delivery.status = status
    delivery.error_message = error
    if message_id:
        delivery.provider_message_id = message_id
    if metadata is not None:
        delivery.metadata = metadata
    # Cleared on every terminal outcome: a "not before" left behind from a retry
    # would make a delivered row look scheduled.
    delivery.scheduled_at = scheduled_at
    if status == UserNotificationDeliveryStatus.DELIVERED:
        delivery.delivered_at = timezone.now()
    delivery.save(
        update_fields=[
            "status",
            "error_message",
            "provider_message_id",
            "metadata",
            "scheduled_at",
            "delivered_at",
            "updated_at",
        ]
    )
