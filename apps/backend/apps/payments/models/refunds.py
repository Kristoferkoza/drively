from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from ..choices import PaymentProvider, PaymentRefundStatus, PaymentRefundType


class PaymentRefund(UuidModel, TimeStampedModel):
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="refunds",
        on_delete=models.CASCADE,
    )
    order = models.ForeignKey(
        "PaymentOrder",
        related_name="refunds",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    transaction = models.ForeignKey(
        "PaymentTransaction",
        related_name="refunds",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    seller_account = models.ForeignKey(
        "PaymentSellerAccount",
        related_name="refunds",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    provider_reference = models.CharField(max_length=120, unique=True)
    status = models.CharField(
        max_length=20,
        choices=PaymentRefundStatus.choices,
        default=PaymentRefundStatus.PENDING,
    )
    refund_type = models.CharField(
        max_length=32,
        choices=PaymentRefundType.choices,
        default=PaymentRefundType.WITHDRAWAL,
    )
    amount = models.PositiveIntegerField()
    platform_fee_amount = models.PositiveIntegerField(default=0)
    provider_fee_amount = models.PositiveIntegerField(default=0)
    seller_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    reason = models.CharField(max_length=255, blank=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("seller_account", "status", "processed_at")),
            models.Index(fields=("provider", "provider_reference")),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} - {self.status}"
