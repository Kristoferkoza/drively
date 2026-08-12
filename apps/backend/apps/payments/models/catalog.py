import uuid

from django.db import models
from django.utils import timezone

from ..choices import (
    PaymentAccessMode,
    PaymentBillingPeriod,
    PaymentProductType,
    PaymentProvider,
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
        # App-level permission gating the payment administration endpoints. It is
        # anchored here (the catalog root) but read as "payments.manage_payment_admin"
        # by IsPaymentAdmin across the whole payments admin surface, not just this
        # model.
        permissions = [
            ("manage_payment_admin", "Can manage payment administration"),
        ]

    def __str__(self) -> str:
        return self.name


class PaymentPrice(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    product = models.ForeignKey(
        "PaymentProduct",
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
