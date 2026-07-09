import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from ..choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentSubscriptionStatus,
)


class PaymentEntitlement(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_entitlements",
        on_delete=models.CASCADE,
    )
    product = models.ForeignKey(
        "PaymentProduct",
        related_name="entitlements",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="entitlements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    code = models.CharField(max_length=160)
    label = models.CharField(max_length=160)
    status = models.CharField(
        max_length=20,
        choices=PaymentEntitlementStatus.choices,
        default=PaymentEntitlementStatus.ACTIVE,
    )
    grant_source = models.CharField(
        max_length=20,
        choices=PaymentEntitlementGrantSource.choices,
        default=PaymentEntitlementGrantSource.CHECKOUT,
    )
    granted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="manual_payment_entitlement_grants",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    grant_reason = models.CharField(max_length=255, blank=True)
    grant_reference = models.CharField(max_length=120, blank=True)
    starts_at = models.DateTimeField(default=timezone.now)
    expires_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "code", "checkout_session"),
                name="uniq_payment_entitlement_source",
            )
        ]
        indexes = [
            models.Index(fields=("user", "code", "status")),
            models.Index(fields=("grant_source", "status")),
            models.Index(fields=("granted_by", "created_at")),
            models.Index(fields=("grant_reference",)),
            models.Index(fields=("expires_at",)),
        ]

    @property
    def is_active_now(self) -> bool:
        return self.status == PaymentEntitlementStatus.ACTIVE and (
            self.expires_at is None or self.expires_at > timezone.now()
        )

    def __str__(self) -> str:
        return f"{self.user_id}: {self.code}"


class PaymentSubscription(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_subscriptions",
        on_delete=models.CASCADE,
    )
    product = models.ForeignKey(
        "PaymentProduct",
        related_name="subscriptions",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        "PaymentPrice",
        related_name="subscriptions",
        on_delete=models.PROTECT,
    )
    checkout_session = models.OneToOneField(
        "PaymentCheckoutSession",
        related_name="subscription",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentSubscriptionStatus.choices,
        default=PaymentSubscriptionStatus.ACTIVE,
    )
    current_period_start = models.DateTimeField(default=timezone.now)
    current_period_end = models.DateTimeField()
    cancel_at_period_end = models.BooleanField(default=False)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    cancellation_reason = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status", "current_period_end")),
            models.Index(fields=("product", "status")),
            models.Index(fields=("cancel_at_period_end", "current_period_end")),
        ]

    @property
    def is_active_now(self) -> bool:
        return self.status == PaymentSubscriptionStatus.ACTIVE and (
            self.current_period_end > timezone.now()
        )

    def __str__(self) -> str:
        return f"{self.user_id}: {self.product.code} - {self.status}"
