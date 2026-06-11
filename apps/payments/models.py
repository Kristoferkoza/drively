import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from .choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentBillingDocumentStatus,
    PaymentBillingDocumentType,
    PaymentBillingPeriod,
    PaymentCheckoutConsentType,
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentScenario,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
    PaymentSubscriptionStatus,
    PaymentTransactionStatus,
)


class PaymentProduct(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    code = models.SlugField(max_length=100, unique=True)
    name = models.CharField(max_length=160)
    description = models.TextField(blank=True)
    product_type = models.CharField(max_length=40, choices=PaymentProductType.choices)
    access_mode = models.CharField(max_length=20, choices=PaymentAccessMode.choices)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("product_type", "name")
        indexes = [
            models.Index(fields=("product_type", "is_active")),
            models.Index(fields=("access_mode", "is_active")),
        ]

    def __str__(self) -> str:
        return self.name


class PaymentPrice(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    product = models.ForeignKey(
        PaymentProduct,
        related_name="prices",
        on_delete=models.CASCADE,
    )
    code = models.SlugField(max_length=120, unique=True)
    label = models.CharField(max_length=120)
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    billing_period = models.CharField(
        max_length=20,
        choices=PaymentBillingPeriod.choices,
        default=PaymentBillingPeriod.ONE_TIME,
    )
    duration_days = models.PositiveSmallIntegerField(null=True, blank=True)
    platform_commission_rate = models.DecimalField(max_digits=5, decimal_places=2)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("product__product_type", "sort_order", "amount")
        indexes = [
            models.Index(fields=("product", "is_active")),
            models.Index(fields=("billing_period", "is_active")),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.label}"


class PaymentCommissionPolicy(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    code = models.SlugField(max_length=120, unique=True)
    name = models.CharField(max_length=160)
    product_type = models.CharField(
        max_length=40,
        choices=PaymentProductType.choices,
        blank=True,
    )
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    fixed_fee_amount = models.PositiveIntegerField(default=0)
    min_fee_amount = models.PositiveIntegerField(default=0)
    max_fee_amount = models.PositiveIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="PLN")
    priority = models.PositiveSmallIntegerField(default=100)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-priority", "code")
        indexes = [
            models.Index(fields=("product_type", "is_active", "priority")),
            models.Index(fields=("source_type", "source_id", "is_active")),
            models.Index(fields=("starts_at", "ends_at")),
        ]

    def __str__(self) -> str:
        return self.name


class PaymentProviderFeePolicy(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    code = models.SlugField(max_length=120, unique=True)
    name = models.CharField(max_length=160)
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    product_type = models.CharField(
        max_length=40,
        choices=PaymentProductType.choices,
        blank=True,
    )
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    fixed_fee_amount = models.PositiveIntegerField(default=0)
    min_fee_amount = models.PositiveIntegerField(default=0)
    max_fee_amount = models.PositiveIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="PLN")
    priority = models.PositiveSmallIntegerField(default=100)
    starts_at = models.DateTimeField(default=timezone.now)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-priority", "code")
        indexes = [
            models.Index(fields=("provider", "is_active", "priority")),
            models.Index(fields=("product_type", "is_active", "priority")),
            models.Index(fields=("source_type", "source_id", "is_active")),
            models.Index(fields=("starts_at", "ends_at")),
        ]

    def __str__(self) -> str:
        return self.name


class PaymentSellerAccount(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    account_type = models.CharField(max_length=20, choices=PaymentSellerAccountType.choices)
    source_type = models.CharField(max_length=60)
    source_id = models.CharField(max_length=120)
    display_name = models.CharField(max_length=180)
    status = models.CharField(
        max_length=24,
        choices=PaymentSellerAccountStatus.choices,
        default=PaymentSellerAccountStatus.ACTIVE,
    )
    provider = models.CharField(
        max_length=32,
        choices=PaymentProvider.choices,
        default=PaymentProvider.DEMO,
    )
    provider_account_id = models.CharField(max_length=120, blank=True)
    onboarding_status = models.CharField(
        max_length=24,
        choices=PaymentSellerOnboardingStatus.choices,
        default=PaymentSellerOnboardingStatus.ACTIVE,
    )
    settlement_model = models.CharField(
        max_length=32,
        choices=PaymentSettlementModel.choices,
        default=PaymentSettlementModel.PROVIDER_SPLIT,
    )
    payouts_managed_by_provider = models.BooleanField(default=True)
    currency = models.CharField(max_length=3, default="PLN")
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("account_type", "display_name")
        constraints = [
            models.UniqueConstraint(
                fields=("source_type", "source_id"),
                name="uniq_payment_seller_account_source",
            )
        ]
        indexes = [
            models.Index(fields=("account_type", "status")),
            models.Index(fields=("source_type", "source_id")),
        ]

    def __str__(self) -> str:
        return self.display_name


class PaymentCheckoutSession(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_checkout_sessions",
        on_delete=models.CASCADE,
    )
    product = models.ForeignKey(
        PaymentProduct,
        related_name="checkout_sessions",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        PaymentPrice,
        related_name="checkout_sessions",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    commission_policy = models.ForeignKey(
        PaymentCommissionPolicy,
        related_name="checkout_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    commission_policy_snapshot = models.JSONField(default=dict, blank=True)
    provider_fee_policy = models.ForeignKey(
        PaymentProviderFeePolicy,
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
        PaymentSellerAccount,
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


class PaymentOrder(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_orders",
        on_delete=models.CASCADE,
    )
    checkout_session = models.OneToOneField(
        PaymentCheckoutSession,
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
        PaymentOrder,
        related_name="lines",
        on_delete=models.CASCADE,
    )
    line_key = models.CharField(max_length=80, default="primary")
    product = models.ForeignKey(
        PaymentProduct,
        related_name="order_lines",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        PaymentPrice,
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


class PaymentTransaction(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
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
        PaymentCheckoutSession,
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


class PaymentRefund(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
        related_name="refunds",
        on_delete=models.CASCADE,
    )
    order = models.ForeignKey(
        PaymentOrder,
        related_name="refunds",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    transaction = models.ForeignKey(
        PaymentTransaction,
        related_name="refunds",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    seller_account = models.ForeignKey(
        PaymentSellerAccount,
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
    amount = models.PositiveIntegerField()
    platform_fee_amount = models.PositiveIntegerField(default=0)
    provider_fee_amount = models.PositiveIntegerField(default=0)
    seller_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    reason = models.CharField(max_length=255, blank=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("seller_account", "status", "processed_at")),
            models.Index(fields=("provider", "provider_reference")),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} - {self.status}"


class PaymentBillingDocument(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_billing_documents",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
        related_name="billing_documents",
        on_delete=models.CASCADE,
    )
    order = models.ForeignKey(
        PaymentOrder,
        related_name="billing_documents",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    document_type = models.CharField(
        max_length=20,
        choices=PaymentBillingDocumentType.choices,
        default=PaymentBillingDocumentType.RECEIPT,
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentBillingDocumentStatus.choices,
        default=PaymentBillingDocumentStatus.ISSUED,
    )
    number = models.CharField(max_length=80, unique=True)
    buyer_name = models.CharField(max_length=180)
    buyer_tax_id = models.CharField(max_length=32, blank=True)
    buyer_email = models.EmailField(blank=True)
    issue_date = models.DateField()
    sale_date = models.DateField()
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    provider_reference = models.CharField(max_length=120, blank=True)
    download_url = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-issue_date", "-created_at")
        constraints = [
            models.UniqueConstraint(
                fields=("checkout_session", "document_type"),
                name="uniq_payment_billing_document_checkout_type",
            )
        ]
        indexes = [
            models.Index(fields=("user", "status", "issue_date")),
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("document_type", "issue_date")),
            models.Index(fields=("number",)),
        ]

    def __str__(self) -> str:
        return f"{self.number} - {self.status}"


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
        PaymentProduct,
        related_name="promotion_codes",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    applies_to_price = models.ForeignKey(
        PaymentPrice,
        related_name="promotion_codes",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    source_type = models.CharField(max_length=60, blank=True)
    source_id = models.CharField(max_length=120, blank=True)
    bonus_product = models.ForeignKey(
        PaymentProduct,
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
        PaymentPromotionCode,
        related_name="redemptions",
        on_delete=models.CASCADE,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_promotion_redemptions",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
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


class PaymentComplaint(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_complaints",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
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
        PaymentCheckoutSession,
        related_name="provider_events",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    transaction = models.ForeignKey(
        PaymentTransaction,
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


class PaymentEntitlement(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_entitlements",
        on_delete=models.CASCADE,
    )
    product = models.ForeignKey(
        PaymentProduct,
        related_name="entitlements",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    checkout_session = models.ForeignKey(
        PaymentCheckoutSession,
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
        PaymentProduct,
        related_name="subscriptions",
        on_delete=models.PROTECT,
    )
    price = models.ForeignKey(
        PaymentPrice,
        related_name="subscriptions",
        on_delete=models.PROTECT,
    )
    checkout_session = models.OneToOneField(
        PaymentCheckoutSession,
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


class PaymentPayout(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    seller_account = models.ForeignKey(
        PaymentSellerAccount,
        related_name="payouts",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentPayoutStatus.choices,
        default=PaymentPayoutStatus.DRAFT,
    )
    period_start = models.DateField()
    period_end = models.DateField()
    gross_amount = models.PositiveIntegerField(default=0)
    platform_fee_amount = models.PositiveIntegerField(default=0)
    provider_fee_amount = models.PositiveIntegerField(default=0)
    seller_amount = models.PositiveIntegerField(default=0)
    payout_amount = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="PLN")
    payout_reference = models.CharField(max_length=120, blank=True)
    scheduled_at = models.DateTimeField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    notes = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-period_end", "-created_at")
        indexes = [
            models.Index(fields=("seller_account", "status", "period_end")),
            models.Index(fields=("paid_at",)),
        ]

    def __str__(self) -> str:
        return f"{self.seller_account} - {self.status} - {self.payout_amount}"
