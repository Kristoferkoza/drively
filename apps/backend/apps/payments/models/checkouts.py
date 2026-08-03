import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from ..choices import (
    CheckoutSessionStatus,
    PaymentCheckoutConsentType,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentScenario,
    PaymentTransactionStatus,
)


class PaymentCheckoutSession(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_checkout_sessions",
        on_delete=models.CASCADE,
    )
    product = models.ForeignKey(
        "PaymentProduct",
        related_name="checkout_sessions",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        "PaymentPrice",
        related_name="checkout_sessions",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    commission_policy = models.ForeignKey(
        "PaymentCommissionPolicy",
        related_name="checkout_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    commission_policy_snapshot = models.JSONField(default=dict, blank=True)
    provider_fee_policy = models.ForeignKey(
        "PaymentProviderFeePolicy",
        related_name="checkout_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    provider_fee_policy_snapshot = models.JSONField(default=dict, blank=True)
    promotion_code = models.ForeignKey(
        "PaymentPromotionCode",
        related_name="checkout_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    promotion_code_snapshot = models.JSONField(default=dict, blank=True)
    promotion_discount_amount = models.PositiveIntegerField(default=0)
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    provider_reference = models.CharField(max_length=80, unique=True)
    # Where the operator wants the payer sent. Blank for providers that have no
    # hosted page of their own, and the serializer then falls back to our own
    # checkout route, which is what every session did before a real operator
    # existed.
    provider_checkout_url = models.URLField(max_length=500, blank=True)
    idempotency_key = models.CharField(max_length=120, blank=True)
    scenario = models.CharField(
        max_length=20,
        choices=PaymentScenario.choices,
        default=PaymentScenario.SUCCESS,
    )
    status = models.CharField(
        max_length=20,
        choices=CheckoutSessionStatus.choices,
        default=CheckoutSessionStatus.PENDING,
    )
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    platform_fee_amount = models.PositiveIntegerField(default=0)
    provider_fee_amount = models.PositiveIntegerField(default=0)
    seller_amount = models.PositiveIntegerField(default=0)
    seller_account = models.ForeignKey(
        "PaymentSellerAccount",
        related_name="checkout_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    platform_commission_rate = models.DecimalField(max_digits=5, decimal_places=2)
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    source_label = models.CharField(max_length=180, blank=True)
    access_granted = models.BooleanField(default=False)
    failure_reason = models.CharField(max_length=255, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "idempotency_key"),
                condition=~models.Q(idempotency_key=""),
                name="uniq_payment_checkout_idempotency_key",
            )
        ]
        indexes = [
            models.Index(fields=("user", "status", "created_at")),
            models.Index(fields=("user", "idempotency_key")),
            models.Index(fields=("product", "status")),
            models.Index(fields=("seller_account", "status", "completed_at")),
            models.Index(fields=("promotion_code", "status")),
            models.Index(fields=("source_type", "source_id")),
            models.Index(fields=("completed_at",)),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} - {self.status}"


class PaymentTransaction(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="transactions",
        on_delete=models.CASCADE,
    )
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    provider_reference = models.CharField(max_length=120, unique=True)
    status = models.CharField(
        max_length=24,
        choices=PaymentTransactionStatus.choices,
        default=PaymentTransactionStatus.CREATED,
    )
    amount = models.PositiveIntegerField()
    provider_fee_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    failure_reason = models.CharField(max_length=255, blank=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("provider", "provider_reference")),
            models.Index(fields=("status", "processed_at")),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} - {self.status}"


class PaymentCheckoutConsent(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="consents",
        on_delete=models.CASCADE,
    )
    consent_type = models.CharField(
        max_length=40,
        choices=PaymentCheckoutConsentType.choices,
    )
    version = models.CharField(max_length=32)
    label = models.CharField(max_length=160)
    statement = models.TextField()
    accepted_at = models.DateTimeField(default=timezone.now)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("consent_type", "version")
        constraints = [
            models.UniqueConstraint(
                fields=("checkout_session", "consent_type", "version"),
                name="uniq_payment_checkout_consent_version",
            )
        ]
        indexes = [
            models.Index(fields=("checkout_session", "consent_type")),
            models.Index(fields=("consent_type", "accepted_at")),
        ]

    def __str__(self) -> str:
        return f"{self.checkout_session_id}: {self.consent_type}"


class PaymentProviderEvent(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    event_type = models.CharField(
        max_length=40,
        choices=PaymentProviderEventType.choices,
    )
    event_id = models.CharField(max_length=160, unique=True)
    status = models.CharField(
        max_length=20,
        choices=PaymentProviderEventStatus.choices,
        default=PaymentProviderEventStatus.PROCESSED,
    )
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="provider_events",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    transaction = models.ForeignKey(
        "PaymentTransaction",
        related_name="provider_events",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    refund = models.ForeignKey(
        "PaymentRefund",
        related_name="provider_events",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    processed_at = models.DateTimeField(null=True, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    error = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("provider", "event_id")),
            models.Index(fields=("status", "created_at")),
            models.Index(fields=("event_type", "created_at")),
        ]

    def __str__(self) -> str:
        return f"{self.provider}:{self.event_id}"
