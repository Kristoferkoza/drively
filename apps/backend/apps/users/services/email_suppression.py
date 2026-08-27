"""Bounce and complaint handling for outbound e-mail (QA-MAIL-011).

Two moving parts, mirroring how `apps.payments.checkout_lifecycle` turns a
`PaymentProviderEvent` into a state change:

* `record_email_provider_event` turns one attributed Resend webhook delivery
  into a row in `EmailProviderEvent` (audit, idempotent by `(provider,
  provider_event_id)`) and applies whatever effect that event type has on
  `EmailSuppression`.
* `is_suppressed` is the one read every send path (`email_delivery.py`) makes
  before attempting a message. Everything else here exists only to keep that
  table correct.

`record_smtp_recipient_refused` is the SMTP road's own, much smaller way into
the same table: a synchronous "550 no such user" during the SMTP conversation
itself, not a provider webhook, so there is no `EmailProviderEvent` for it.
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

# Owner decision 2026-08-27 (spec D2): a starting point, not a measurement -
# the product has no real traffic yet to derive it from. Three distinct
# messages that never confirmed delivery is worse than one transient mailbox
# problem and short of weeks of silence; revisit after the first weeks of
# pilot traffic.
SOFT_FAILURE_THRESHOLD = 3
SOFT_FAILURE_WINDOW = timedelta(days=30)


def normalize_email(email: str) -> str:
    return (email or "").strip().lower()


def is_suppressed(email: str) -> bool:
    """Whether a send to this address should be skipped instead of attempted.

    The one read every send path makes. Normalized the same way a suppression
    is written (`_suppress`), or a case difference would make the check miss
    a row that is really there.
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

    `get_or_create` on the same unique constraint the table enforces is what
    makes a Svix retry of the same delivery attempt harmless: the second
    delivery finds its row already there and the effect below never runs
    twice.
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

    `SMTPRecipientsRefused` is a synchronous "550 no such user" from the same
    SMTP conversation, not an asynchronous DSN, so it costs nothing to fold
    into the same suppression table the Resend webhook writes to. There is no
    `EmailProviderEvent` for this path: SMTP has no webhook, so there is
    nothing to log beyond the suppression itself.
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

    A single message can retry its own delivery several times before it
    resolves, so what counts is *distinct messages*, not events: three
    `email.delivery_delayed` for the same `provider_message_id` is one
    unresolved message, not three. A confirmed `email.delivered` resets the
    streak, so a delay before it does not count toward one that starts after.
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

    An address already actively suppressed is left alone: a second bounce
    does not need a second reason on the same row. A released row is flipped
    back on rather than duplicated, so its history stays on one line instead
    of looking new.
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
