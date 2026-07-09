import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from ..choices import (
    PaymentProductType,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)


class PaymentPromotionCode(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    code = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    discount_type = models.CharField(
        max_length=20,
        choices=PaymentPromotionDiscountType.choices,
        default=PaymentPromotionDiscountType.NONE,
    )
    discount_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    discount_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    minimum_amount = models.PositiveIntegerField(default=0)
    requires_purchase = models.BooleanField(default=True)
    applies_to_product_type = models.CharField(
        max_length=40,
        choices=PaymentProductType.choices,
        blank=True,
    )
    applies_to_product = models.ForeignKey(
        "PaymentProduct",
        related_name="promotion_codes",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    applies_to_price = models.ForeignKey(
        "PaymentPrice",
        related_name="promotion_codes",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    bonus_product = models.ForeignKey(
        "PaymentProduct",
        related_name="bonus_promotion_codes",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    bonus_entitlement_code = models.CharField(max_length=160, blank=True)
    bonus_entitlement_label = models.CharField(max_length=160, blank=True)
    bonus_duration_days = models.PositiveSmallIntegerField(null=True, blank=True)
    max_redemptions = models.PositiveIntegerField(null=True, blank=True)
    max_redemptions_per_user = models.PositiveSmallIntegerField(default=1)
    redeemed_count = models.PositiveIntegerField(default=0)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("code",)
        indexes = [
            models.Index(fields=("code", "is_active")),
            models.Index(fields=("applies_to_product_type", "is_active")),
            models.Index(fields=("applies_to_product", "is_active")),
            models.Index(fields=("applies_to_price", "is_active")),
            models.Index(fields=("source_type", "source_id", "is_active")),
            models.Index(fields=("starts_at", "ends_at")),
        ]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.code


class PaymentPromotionRedemption(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    promotion_code = models.ForeignKey(
        "PaymentPromotionCode",
        related_name="redemptions",
        on_delete=models.CASCADE,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_promotion_redemptions",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="promotion_redemptions",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    bonus_entitlement = models.ForeignKey(
        "PaymentEntitlement",
        related_name="promotion_redemptions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentPromotionRedemptionStatus.choices,
        default=PaymentPromotionRedemptionStatus.APPLIED,
    )
    original_amount = models.PositiveIntegerField(default=0)
    discount_amount = models.PositiveIntegerField(default=0)
    final_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    redeemed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("promotion_code", "checkout_session"),
                condition=models.Q(checkout_session__isnull=False),
                name="uniq_payment_promotion_checkout_redemption",
            )
        ]
        indexes = [
            models.Index(fields=("promotion_code", "status")),
            models.Index(fields=("user", "created_at")),
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("source_type", "source_id")),
        ]

    def __str__(self) -> str:
        return f"{self.promotion_code.code} - {self.status}"
