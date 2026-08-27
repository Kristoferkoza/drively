"""Provider events and the suppression list for outbound e-mail (QA-MAIL-011).

Mirrors `apps.payments.models.checkouts.PaymentProviderEvent`: a raw,
idempotent log of what a provider told us, plus one derived table that
answers the only question a send path actually needs to ask, "is this address
still good". `EmailProviderEvent` is the audit trail; `EmailSuppression` is
what `apps.users.services.email_suppression.is_suppressed` reads before every
send, in the queue (`process_pending_email_deliveries`) and in account mail
(`send_account_email`).
"""

import uuid

from django.db import models


class EmailProvider(models.TextChoices):
    """Mirrors the REST providers `email_delivery.py` can select, not the SMTP
    road: SMTP has no webhook to receive from. The cheap thing SMTP gets
    instead is `EmailSuppressionSource.SMTP_INLINE`.
    """

    RESEND = "resend", "Resend"


class EmailProviderEvent(models.Model):
    """One row per webhook delivery attempt from an e-mail provider.

    `event_type` is a free string, not a `TextChoices`: Resend adding an
    event type must not require a migration to read it, the same reason
    `PaymentProviderEvent.payload` stores the untouched body.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    provider = models.CharField(max_length=32, choices=EmailProvider.choices)
    # The Svix `svix-id` header: stable across Svix's own retries of the same
    # delivery attempt, which is what makes re-processing safe.
    provider_event_id = models.CharField(max_length=160)
    event_type = models.CharField(max_length=40)
    recipient = models.EmailField(blank=True)
    # Resend's `data.email_id`: the message this event is about, not the
    # event itself. Lets a bounce be joined back to
    # `UserNotificationDelivery.provider_message_id`.
    provider_message_id = models.CharField(max_length=255, blank=True)
    bounce_type = models.CharField(max_length=32, blank=True)
    bounce_subtype = models.CharField(max_length=32, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("provider", "provider_event_id"),
                name="unique_email_provider_event",
            ),
        ]
        indexes = [
            models.Index(fields=("recipient", "event_type", "-received_at")),
        ]

    def __str__(self) -> str:
        return f"{self.provider}:{self.provider_event_id}"


class EmailSuppressionReason(models.TextChoices):
    HARD_BOUNCE = "hard_bounce", "Twarde odbicie"
    COMPLAINT = "complaint", "Zgłoszenie spamu"
    REPEATED_SOFT_FAILURE = "repeated_soft_failure", "Powtarzające się miękkie odbicia"
    MANUAL = "manual", "Ręczne dodanie"


class EmailSuppressionSource(models.TextChoices):
    RESEND_WEBHOOK = "resend_webhook", "Webhook Resend"
    SMTP_INLINE = "smtp_inline", "Odrzucenie SMTP w trakcie wysyłki"
    ADMIN = "admin", "Panel administracyjny"


class EmailSuppression(models.Model):
    """One address, one row. Enforcement (`is_suppressed`) reads only this
    table; the history of *why* lives in `EmailProviderEvent` and is not
    duplicated here.

    Not scoped to a school, on purpose (QA-MAIL-011 spec, Global Constraints):
    a dead mailbox is a property of the address and of the sender's own
    reputation, not of the school-student relationship, so the same address
    stays suppressed for every school that might otherwise send to it.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    email = models.EmailField(unique=True)
    reason = models.CharField(max_length=32, choices=EmailSuppressionReason.choices)
    source = models.CharField(max_length=32, choices=EmailSuppressionSource.choices)
    suppressed_at = models.DateTimeField()
    # Null while active. Set on release, the row is kept rather than deleted
    # so a re-suppression has its own history instead of looking new.
    released_at = models.DateTimeField(null=True, blank=True)
    last_event = models.ForeignKey(
        EmailProviderEvent,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="suppressions",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [models.Index(fields=("email", "released_at"))]

    def __str__(self) -> str:
        return f"{self.email} ({self.reason})"
