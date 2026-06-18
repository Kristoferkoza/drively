import uuid

from django.conf import settings
from django.db import models

from ..choices import PaymentOrderStatus


class PaymentOrder(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_orders",
        on_delete=models.CASCADE,
    )
    checkout_session = models.OneToOneField(
        "PaymentCheckoutSession",
        related_name="order",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=24,
        choices=PaymentOrderStatus.choices,
        default=PaymentOrderStatus.PENDING_PAYMENT,
    )
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    platform_fee_amount = models.PositiveIntegerField(default=0)
    provider_fee_amount = models.PositiveIntegerField(default=0)
    seller_amount = models.PositiveIntegerField(default=0)
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    source_label = models.CharField(max_length=180, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status", "created_at")),
            models.Index(fields=("status", "paid_at")),
            models.Index(fields=("source_type", "source_id")),
        ]

    def __str__(self) -> str:
        return f"{self.uuid} - {self.status}"


class PaymentOrderLine(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    order = models.ForeignKey(
        "PaymentOrder",
        related_name="lines",
        on_delete=models.CASCADE,
    )
    line_key = models.CharField(max_length=80, default="primary")
    product = models.ForeignKey(
        "PaymentProduct",
        related_name="order_lines",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        "PaymentPrice",
        related_name="order_lines",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    label = models.CharField(max_length=180)
    quantity = models.PositiveSmallIntegerField(default=1)
    unit_amount = models.PositiveIntegerField()
    total_amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("created_at", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("order", "line_key"),
                name="uniq_payment_order_line_key",
            )
        ]
        indexes = [
            models.Index(fields=("order", "line_key")),
            models.Index(fields=("product",)),
            models.Index(fields=("source_type", "source_id")),
        ]

    def __str__(self) -> str:
        return self.label
