import uuid

from django.db import models

from ..choices import (
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)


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
    # The three numbers a school gives before it may sell (L26-PAY-02). Stored
    # normalised, so a NIP is ten digits and a bank account is a bare IBAN,
    # whatever grouping was typed into the panel.
    tax_id = models.CharField(max_length=10, blank=True)
    registry_id = models.CharField(max_length=14, blank=True)
    bank_account = models.CharField(max_length=28, blank=True)
    # When the seller last submitted that data. A new submission is a new thing
    # to approve, so this moves and the approval goes away with it.
    company_data_submitted_at = models.DateTimeField(null=True, blank=True)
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
