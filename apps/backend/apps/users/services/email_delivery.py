"""E-mail delivery for notifications (L26-KOM-02).

Until now every `UserNotificationDelivery` on the e-mail channel stayed
``pending`` forever. A queue nobody drains is worse than no queue: the panel
shows a promise the product never keeps.

Three decisions worth stating, because each one had a tempting alternative:

* **The provider sits behind an adapter.** Resend was the owner's choice
  (2026-07-26, question 11), but the module knows only "something that takes a
  message and returns an id or an error". Swapping providers is one class.
* **No new dependency.** Resend is a plain REST endpoint, so this uses
  ``urllib`` from the standard library. An SDK would install third-party code
  for what is one POST, and would tie the module to one vendor more tightly
  than the adapter it lives behind.
* **Without a key, delivery is skipped, not failed.** A school that has not
  configured e-mail has nothing broken — the row records *why* it was skipped,
  so "we never sent it" always has an answer. Failing would fill the queue with
  red rows describing a decision nobody made yet.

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

from django.conf import settings
from django.utils import timezone

from ..models.notifications import (
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
)

logger = logging.getLogger(__name__)

RESEND_ENDPOINT = "https://api.resend.com/emails"
REQUEST_TIMEOUT_SECONDS = 10
# One pass processes a bounded slice so a backlog cannot turn a single run into
# an unbounded job. What is left waits for the next run, which is the correct
# behaviour for a queue.
DELIVERY_BATCH_SIZE = 50
# Addresses that exist only in seeded demo data. Configurable because a
# deployment may seed something else, but never empty by default: the cost of
# forgetting is measured in sender reputation, not in a failed test.
DEFAULT_BLOCKED_DOMAINS = ("drively.com",)


@dataclass(frozen=True)
class DeliveryOutcome:
    """What happened to one message. ``skipped`` is not a failure."""

    delivered: bool
    skipped: bool = False
    message_id: str = ""
    error: str = ""


class EmailAdapter:
    """Anything that can take one message and report what happened to it."""

    def send(self, *, to: str, subject: str, body: str) -> DeliveryOutcome:
        raise NotImplementedError


class DisabledEmailAdapter(EmailAdapter):
    """No provider key configured — the product says so instead of pretending."""

    def __init__(self, reason: str):
        self.reason = reason

    def send(self, *, to: str, subject: str, body: str) -> DeliveryOutcome:
        return DeliveryOutcome(delivered=False, skipped=True, error=self.reason)


class ResendEmailAdapter(EmailAdapter):
    """Resend over its REST API (no SDK, no extra dependency)."""

    def __init__(self, api_key: str, sender: str):
        self._api_key = api_key
        self._sender = sender

    def send(self, *, to: str, subject: str, body: str) -> DeliveryOutcome:
        payload = json.dumps(
            {
                "from": self._sender,
                "to": [to],
                "subject": subject,
                "text": body,
            }
        ).encode("utf-8")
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
            # A bare status does not say what to fix — that cost a real
            # debugging session. The provider's error *name* does say it
            # (validation_error, not_authorized...) and, unlike the message
            # body, cannot echo the recipient's address.
            return DeliveryOutcome(delivered=False, error=_describe_http_error(error))
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            logger.warning("Resend delivery failed: %s", type(error).__name__)
            return DeliveryOutcome(
                delivered=False,
                error="Nie udało się połączyć z dostawcą poczty.",
            )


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


def get_email_adapter() -> EmailAdapter:
    """Pick the adapter from configuration, never from the caller."""
    api_key = getattr(settings, "RESEND_API_KEY", "")
    sender = getattr(settings, "NOTIFICATION_EMAIL_FROM", "") or getattr(
        settings, "DEFAULT_FROM_EMAIL", ""
    )

    if not api_key:
        return DisabledEmailAdapter(
            "Wysyłka e-mail nie jest skonfigurowana (brak klucza dostawcy)."
        )
    if not sender:
        return DisabledEmailAdapter("Wysyłka e-mail nie jest skonfigurowana (brak adresu nadawcy).")
    return ResendEmailAdapter(api_key, sender)


def process_pending_email_deliveries(*, adapter: EmailAdapter | None = None) -> dict:
    """Drain the e-mail queue once and report what happened."""
    adapter = adapter or get_email_adapter()
    pending = list(
        UserNotificationDelivery.objects.filter(
            channel=UserNotificationDeliveryChannel.EMAIL,
            status=UserNotificationDeliveryStatus.PENDING,
        )
        .select_related("notification", "notification__user")
        .order_by("created_at", "id")[:DELIVERY_BATCH_SIZE]
    )

    counts = {"delivered": 0, "failed": 0, "skipped": 0}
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
                error="Adres należy do danych demonstracyjnych — nie wysyłamy.",
            )
            counts["skipped"] += 1
            continue

        outcome = adapter.send(
            to=recipient,
            subject=notification.title,
            body=notification.message,
        )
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
        else:
            _record(
                delivery,
                UserNotificationDeliveryStatus.FAILED,
                error=outcome.error,
            )
            counts["failed"] += 1

    return counts


def _record(delivery, status, *, message_id: str = "", error: str = "") -> None:
    delivery.status = status
    delivery.error_message = error
    if message_id:
        delivery.provider_message_id = message_id
    if status == UserNotificationDeliveryStatus.DELIVERED:
        delivery.delivered_at = timezone.now()
    delivery.save(
        update_fields=[
            "status",
            "error_message",
            "provider_message_id",
            "delivered_at",
            "updated_at",
        ]
    )
