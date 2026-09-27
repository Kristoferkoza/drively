"""The one road out of the product for e-mail.

One ``EmailAdapter`` chosen by ``EMAIL_PROVIDER``, SMTP by default because every provider on the shortlist relays it; an unconfigured provider skips a notification and fails account mail, a registration that promises a message and sends none being broken, and seeded demo addresses are skipped so a burst of bounces cannot ruin a new domain's reputation.
"""

from __future__ import annotations

import logging
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db.models import Q
from django.utils import timezone

from apps.common.brand import DEMO_EMAIL_DOMAIN

from ..models.notifications import (
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
)
from .email_adapters import (
    DisabledEmailAdapter,
    EmailAdapter,
    EmailDeliveryError,
    EmailSuppressedError,
    ResendEmailAdapter,
    SmtpEmailAdapter,
)
from .email_content import build_notification_email
from .email_suppression import is_suppressed

logger = logging.getLogger(__name__)

# Settings validates `EMAIL_PROVIDER` against the same pair at boot. It cannot
# import this module (an app importing settings that imports the app), so the
# two values are spelled out in both places on purpose.
EMAIL_PROVIDER_SMTP = "smtp"
EMAIL_PROVIDER_RESEND = "resend"
# One pass processes a bounded slice so a backlog cannot turn a single run into
# an unbounded job. What is left waits for the next run, which is the correct
# behaviour for a queue.
DELIVERY_BATCH_SIZE = 50
# How long to wait before each next attempt, so a message gets four tries over
# roughly an hour. The first wait is not shorter than the ticker's five minutes:
# a delay the ticker cannot observe is not a delay.
RETRY_DELAYS_MINUTES = (5, 15, 45)
MAX_DELIVERY_ATTEMPTS = len(RETRY_DELAYS_MINUTES) + 1
# A 429 from the provider's daily quota does not lift in 45 minutes, so the
# ladder above would burn three tries inside the same exhausted day: this wait
# lands past the daily reset whatever time of day it falls on.
RATE_LIMIT_RETRY_DELAY_MINUTES = 24 * 60
# ponytail: the attempt counter lives in `metadata`, not in a column of its own.
# Nothing queries by it - the queue filters on status and `scheduled_at` - and a
# column would cost a migration for a number only its own row reads.
ATTEMPTS_KEY = "deliveryAttempts"
# Addresses that exist only in seeded demo data. Configurable because a
# deployment may seed something else, but never empty by default: the cost of
# forgetting is measured in sender reputation, not in a failed test.
DEFAULT_BLOCKED_DOMAINS = (DEMO_EMAIL_DOMAIN,)


def blocked_domains() -> tuple[str, ...]:
    configured = getattr(settings, "NOTIFICATION_EMAIL_BLOCKED_DOMAINS", None)
    if configured is None:
        return DEFAULT_BLOCKED_DOMAINS
    return tuple(domain.strip().lower() for domain in configured if domain.strip())


def is_blocked_recipient(email: str) -> bool:
    domain = email.rsplit("@", 1)[-1].lower()
    return domain in blocked_domains()


def get_email_adapter(*, sender: str = "") -> EmailAdapter:
    """Pick the adapter from configuration, never from the caller.

    ``sender`` lets account mail and notifications keep different From addresses on the one verified domain.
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

    A verification link is the account, so every non-delivery is an error the caller answers for, a blocked demo recipient included.
    """
    if is_blocked_recipient(to):
        raise EmailDeliveryError("Adres należy do danych demonstracyjnych, nie wysyłamy.")
    if is_suppressed(to):
        # A hard bounce does not become deliverable on a retry, and it has its
        # own class so an enumeration-safe caller keeps one neutral answer.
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
            # a hard bounce, a complaint or a repeated soft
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

    # What the queue still holds after this pass, the batch cap's leftovers and
    # everything waiting out a retry: counting this pass alone read "nothing
    # failed" while a message sat in its third wait.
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

    The row stays ``PENDING`` between attempts, the queue being what still has to go out, and the attempt count and last error stay visible either way.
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
