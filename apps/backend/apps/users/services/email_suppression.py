"""Bounce and complaint handling for outbound e-mail.

`record_email_provider_event` turns one webhook delivery into an audit row and applies its effect, `is_suppressed` is the read every send path makes first, and `record_smtp_recipient_refused` is the SMTP road into the same table: a synchronous refusal rather than a webhook, so nothing is logged beyond the suppression itself.
"""

from datetime import timedelta

from django.utils import timezone

from ..models.email_events import (
    EmailProviderEvent,
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)

RESEND_EVENT_BOUNCED = "email.bounced"
RESEND_EVENT_COMPLAINED = "email.complained"
RESEND_EVENT_DELIVERED = "email.delivered"
RESEND_EVENT_DELIVERY_DELAYED = "email.delivery_delayed"
RESEND_EVENT_SUPPRESSION_ADDED = "suppression.added"
RESEND_EVENT_SUPPRESSION_REMOVED = "suppression.removed"

SUPPRESSION_ORIGIN_MANUAL = "manual"

# A starting point rather than a measurement, the product having no traffic to
# derive one from: three messages that never confirmed delivery is worse than
# one transient mailbox problem and short of weeks of silence.
SOFT_FAILURE_THRESHOLD = 3
SOFT_FAILURE_WINDOW = timedelta(days=30)


def normalize_email(email: str) -> str:
    return (email or "").strip().lower()


def is_suppressed(email: str) -> bool:
    """Whether a send to this address should be skipped instead of attempted.

    Normalized the way a suppression is written, or a case difference makes the check miss a row that is really there.
    """

    normalized = normalize_email(email)
    if not normalized:
        return False
    return EmailSuppression.objects.filter(email=normalized, released_at__isnull=True).exists()


def record_email_provider_event(
    *,
    provider: str,
    provider_event_id: str,
    event_type: str,
    recipient: str = "",
    provider_message_id: str = "",
    bounce_type: str = "",
    bounce_subtype: str = "",
    payload: dict | None = None,
) -> EmailProviderEvent:
    """Log one webhook delivery and apply its effect, exactly once.

    `get_or_create` on the table's own unique constraint makes a retry harmless: the second delivery finds its row and the effect never runs twice.
    """

    event, created = EmailProviderEvent.objects.get_or_create(
        provider=provider,
        provider_event_id=provider_event_id,
        defaults={
            "event_type": event_type,
            "recipient": recipient,
            "provider_message_id": provider_message_id,
            "bounce_type": bounce_type,
            "bounce_subtype": bounce_subtype,
            "payload": payload or {},
        },
    )
    if created:
        _apply(event)
    return event


def record_smtp_recipient_refused(email: str) -> None:
    """The cheap SMTP-road win the spec calls out (D3).

    A synchronous refusal inside the SMTP conversation rather than an asynchronous notice, so it folds into the same table with no provider event to log.
    """

    _suppress(
        email,
        reason=EmailSuppressionReason.HARD_BOUNCE,
        source=EmailSuppressionSource.SMTP_INLINE,
        event=None,
    )


def _apply(event: EmailProviderEvent) -> None:
    if event.event_type == RESEND_EVENT_BOUNCED:
        _suppress(
            event.recipient,
            reason=EmailSuppressionReason.HARD_BOUNCE,
            source=EmailSuppressionSource.RESEND_WEBHOOK,
            event=event,
        )
    elif event.event_type == RESEND_EVENT_COMPLAINED:
        _suppress(
            event.recipient,
            reason=EmailSuppressionReason.COMPLAINT,
            source=EmailSuppressionSource.RESEND_WEBHOOK,
            event=event,
        )
    elif event.event_type == RESEND_EVENT_DELIVERY_DELAYED:
        _register_soft_failure(event)
    elif event.event_type == RESEND_EVENT_SUPPRESSION_ADDED:
        origin = str((event.payload.get("data") or {}).get("origin", ""))
        if origin == SUPPRESSION_ORIGIN_MANUAL:
            _suppress_if_new(
                event.recipient,
                reason=EmailSuppressionReason.MANUAL,
                source=EmailSuppressionSource.RESEND_WEBHOOK,
                event=event,
            )
        # `origin` of `bounce`/`complaint` confirms an event `email.bounced`/
        # `email.complained` already handled: idempotent, no side effect.
    elif event.event_type == RESEND_EVENT_SUPPRESSION_REMOVED:
        _release(event.recipient)
    # `email.delivered` and anything else Resend adds: recorded above for the
    # audit trail and, for `email.delivered`, as the reset marker the soft
    # failure count below reads. Neither has a suppression effect of its own.


def _register_soft_failure(event: EmailProviderEvent) -> None:
    """Escalate a recipient whose messages keep not-quite-arriving.

    Distinct messages count rather than events, one message retrying itself several times, and a confirmed delivery resets the streak.
    """

    recipient = event.recipient
    if not recipient:
        return

    window_start = event.received_at - SOFT_FAILURE_WINDOW
    last_delivered = (
        EmailProviderEvent.objects.filter(
            recipient=recipient,
            event_type=RESEND_EVENT_DELIVERED,
            received_at__gte=window_start,
        )
        .order_by("-received_at")
        .first()
    )

    delayed = EmailProviderEvent.objects.filter(
        recipient=recipient,
        event_type=RESEND_EVENT_DELIVERY_DELAYED,
        received_at__gte=window_start,
    )
    if last_delivered is not None:
        delayed = delayed.filter(received_at__gt=last_delivered.received_at)

    distinct_messages = (
        delayed.exclude(provider_message_id="")
        .values_list("provider_message_id", flat=True)
        .distinct()
        .count()
    )
    if distinct_messages >= SOFT_FAILURE_THRESHOLD:
        _suppress(
            recipient,
            reason=EmailSuppressionReason.REPEATED_SOFT_FAILURE,
            source=EmailSuppressionSource.RESEND_WEBHOOK,
            event=event,
        )


def _suppress(email: str, *, reason: str, source: str, event: EmailProviderEvent | None) -> None:
    """Create or reactivate a suppression.

    An address already suppressed is left alone and a released row is flipped back on rather than duplicated, so its history stays on one line.
    """

    normalized = normalize_email(email)
    if not normalized:
        return

    existing = EmailSuppression.objects.filter(email=normalized).first()
    if existing is None:
        EmailSuppression.objects.create(
            email=normalized,
            reason=reason,
            source=source,
            suppressed_at=timezone.now(),
            last_event=event,
        )
        return
    if existing.released_at is not None:
        existing.reason = reason
        existing.source = source
        existing.suppressed_at = timezone.now()
        existing.released_at = None
        existing.last_event = event
        existing.save(
            update_fields=[
                "reason",
                "source",
                "suppressed_at",
                "released_at",
                "last_event",
                "updated_at",
            ]
        )


def _suppress_if_new(
    email: str, *, reason: str, source: str, event: EmailProviderEvent | None
) -> None:
    """Only for a manual `suppression.added`: never touch a row that already
    exists, even a released one, so a manual entry on Resend's own dashboard
    cannot override a decision already made about that address here.
    """

    normalized = normalize_email(email)
    if not normalized or EmailSuppression.objects.filter(email=normalized).exists():
        return
    EmailSuppression.objects.create(
        email=normalized,
        reason=reason,
        source=source,
        suppressed_at=timezone.now(),
        last_event=event,
    )


def _release(email: str) -> None:
    normalized = normalize_email(email)
    if not normalized:
        return
    EmailSuppression.objects.filter(email=normalized, released_at__isnull=True).update(
        released_at=timezone.now()
    )
