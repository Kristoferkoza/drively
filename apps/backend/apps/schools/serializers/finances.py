from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from apps.payments.company_data import (
    validate_bank_account,
    validate_registry_id,
    validate_tax_id,
)


class SchoolFinancePaymentSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    enrollmentUuid = serializers.UUIDField()
    paymentUuid = serializers.UUIDField(allow_null=True)
    studentName = serializers.CharField()
    studentEmail = serializers.EmailField()
    courseLabel = serializers.CharField()
    category = serializers.CharField()
    categoryName = serializers.CharField()
    status = serializers.CharField()
    amount = serializers.IntegerField(min_value=0)
    refundedAmount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    promotionCode = serializers.CharField(allow_blank=True)
    promotionDiscountAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    totalPrice = serializers.IntegerField(min_value=0)
    paidAt = serializers.DateTimeField(allow_null=True)
    refundedAt = serializers.DateTimeField(allow_null=True)
    startedAt = serializers.DateField()


class SchoolFinanceCategorySummarySerializer(serializers.Serializer):
    category = serializers.CharField()
    categoryName = serializers.CharField()
    revenue = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paymentsCount = serializers.IntegerField(min_value=0)


class SchoolFinanceSummarySerializer(serializers.Serializer):
    monthlyRevenue = serializers.IntegerField(min_value=0)
    monthlyPlatformFeeAmount = serializers.IntegerField(min_value=0)
    monthlyProviderFeeAmount = serializers.IntegerField(min_value=0)
    monthlySellerAmount = serializers.IntegerField(min_value=0)
    totalRevenue = serializers.IntegerField(min_value=0)
    totalPlatformFeeAmount = serializers.IntegerField(min_value=0)
    totalProviderFeeAmount = serializers.IntegerField(min_value=0)
    totalSellerAmount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paidCount = serializers.IntegerField(min_value=0)
    overdueCount = serializers.IntegerField(min_value=0)


class SchoolFinancePayoutSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    status = serializers.CharField()
    periodStart = serializers.DateField()
    periodEnd = serializers.DateField()
    grossAmount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    payoutAmount = serializers.IntegerField(min_value=0)
    currency = serializers.CharField()
    scheduledAt = serializers.DateTimeField(allow_null=True)
    paidAt = serializers.DateTimeField(allow_null=True)
    payoutReference = serializers.CharField(allow_blank=True)
    notes = serializers.CharField(allow_blank=True)


class SchoolFinanceSettlementSerializer(serializers.Serializer):
    sellerAccountUuid = serializers.UUIDField(allow_null=True)
    sellerName = serializers.CharField(allow_blank=True)
    sellerStatus = serializers.CharField(allow_blank=True)
    provider = serializers.CharField(allow_blank=True)
    providerAccountId = serializers.CharField(allow_blank=True)
    onboardingStatus = serializers.CharField(allow_blank=True)
    settlementModel = serializers.CharField(allow_blank=True)
    payoutsManagedByProvider = serializers.BooleanField()
    currency = serializers.CharField()
    grossAmount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    # Signed: a refund that keeps the commission can take more than the sale left the school.
    sellerAmount = serializers.IntegerField()
    providerNetAmount = serializers.IntegerField()
    providerPaidAmount = serializers.IntegerField(min_value=0)
    providerScheduledAmount = serializers.IntegerField(min_value=0)
    # The operator's report minus the net of the sales its payouts settle, either sign.
    operatorDifferenceAmount = serializers.IntegerField()
    refundedAfterPayoutAmount = serializers.IntegerField(min_value=0)
    providerPendingAmount = serializers.IntegerField(min_value=0)
    owedToPlatformAmount = serializers.IntegerField(min_value=0)
    lastProviderPayout = SchoolFinancePayoutSerializer(allow_null=True)


class SchoolFinanceOverviewSerializer(serializers.Serializer):
    summary = SchoolFinanceSummarySerializer()
    monthlyRevenue = serializers.ListField(child=serializers.DictField())
    categoryTotals = SchoolFinanceCategorySummarySerializer(many=True)
    payments = SchoolFinancePaymentSerializer(many=True)
    paymentsTotalCount = serializers.IntegerField(min_value=0)
    # Null for a member of narrower reach: the payouts behind it are the whole
    # school's and the rows beside them are not.
    settlement = SchoolFinanceSettlementSerializer(allow_null=True)


class SchoolFinanceSettlementTransactionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    providerReference = serializers.CharField()
    productName = serializers.CharField()
    sourceType = serializers.CharField(allow_blank=True)
    sourceLabel = serializers.CharField(allow_blank=True)
    amount = serializers.IntegerField(min_value=0)
    platformFeeAmount = serializers.IntegerField(min_value=0)
    providerFeeAmount = serializers.IntegerField(min_value=0)
    sellerAmount = serializers.IntegerField(min_value=0)
    providerNetAmount = serializers.IntegerField(min_value=0)
    currency = serializers.CharField()
    completedAt = serializers.DateTimeField(allow_null=True)


class SchoolFinanceSettlementDetailSerializer(serializers.Serializer):
    summary = SchoolFinanceSettlementSerializer()
    providerPayouts = SchoolFinancePayoutSerializer(many=True)
    providerPayoutsTotalCount = serializers.IntegerField(min_value=0)
    transactions = SchoolFinanceSettlementTransactionSerializer(many=True)
    transactionsTotalCount = serializers.IntegerField(min_value=0)


def run_field_validator(validator, value: str) -> str:
    """Turns a Django ValidationError into the DRF one a field expects.

    The validators are Django's because the model uses them too, and letting that exception through answers 500 to a typo.
    """
    try:
        return validator(value)
    except DjangoValidationError as error:
        raise serializers.ValidationError(error.messages[0], code="invalid_value") from error


class SchoolSellerAccountSerializer(serializers.Serializer):
    """What the school sees about its own ability to take money."""

    status = serializers.CharField()
    statusLabel = serializers.CharField()
    onboardingStatus = serializers.CharField()
    onboardingLabel = serializers.CharField()
    canSell = serializers.BooleanField()
    taxId = serializers.CharField(allow_blank=True)
    registryId = serializers.CharField(allow_blank=True)
    bankAccount = serializers.CharField(allow_blank=True)
    companyDataSubmittedAt = serializers.DateTimeField(allow_null=True)


class SchoolSellerAccountSubmissionSerializer(serializers.Serializer):
    """The three numbers, validated by their own checksums.

    The validators live next to the model they describe, so every caller refuses the same numbers.
    """

    taxId = serializers.CharField(max_length=32)
    registryId = serializers.CharField(max_length=32)
    bankAccount = serializers.CharField(max_length=40)

    def validate_taxId(self, value: str) -> str:
        return run_field_validator(validate_tax_id, value)

    def validate_registryId(self, value: str) -> str:
        return run_field_validator(validate_registry_id, value)

    def validate_bankAccount(self, value: str) -> str:
        return run_field_validator(validate_bank_account, value)
