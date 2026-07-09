import uuid

from django.conf import settings
from django.db import models

from ..choices import PaymentComplaintStatus, PaymentComplaintType


class PaymentComplaint(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_complaints",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="complaints",
        on_delete=models.CASCADE,
    )
    complaint_type = models.CharField(
        max_length=32,
        choices=PaymentComplaintType.choices,
        default=PaymentComplaintType.OTHER,
    )
    status = models.CharField(
        max_length=24,
        choices=PaymentComplaintStatus.choices,
        default=PaymentComplaintStatus.NEW,
    )
    subject = models.CharField(max_length=160)
    message = models.TextField()
    contact_email = models.EmailField(blank=True)
    requested_amount = models.PositiveIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="PLN")
    refund = models.OneToOneField(
        "PaymentRefund",
        related_name="complaint",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    handled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="handled_payment_complaints",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    handled_at = models.DateTimeField(null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolution_note = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("status", "created_at")),
            models.Index(fields=("handled_by", "status")),
        ]

    def __str__(self) -> str:
        return f"{self.checkout_session_id}: {self.subject}"
