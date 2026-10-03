from uuid import UUID

from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ..consents import get_required_checkout_consents
from ..entitlements.queries import entitlement_is_active
from ..models import (
    PaymentBillingDocument,
    PaymentCheckoutConsent,
    PaymentEntitlement,
    PaymentOrderLine,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionRedemption,
    PaymentRefund,
)


class PaymentPriceSerializer(serializers.ModelSerializer):
    billingPeriod = serializers.CharField(source="billing_period")
    durationDays = serializers.IntegerField(source="duration_days", allow_null=True)
    platformCommissionRate = serializers.DecimalField(
        source="platform_commission_rate",
        max_digits=5,
        decimal_places=2,
        coerce_to_string=False,
    )

    class Meta:
        model = PaymentPrice
        fields = (
            "uuid",
            "code",
            "label",
            "amount",
            "currency",
            "billingPeriod",
            "durationDays",
            "platformCommissionRate",
        )


class PaymentCheckoutConsentDefinitionSerializer(serializers.Serializer):
    consentType = serializers.CharField()
    version = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    statement = serializers.CharField()


class PaymentProductSerializer(serializers.ModelSerializer):
    productType = serializers.CharField(source="product_type")
    accessMode = serializers.CharField(source="access_mode")
    prices = PaymentPriceSerializer(many=True)
    requiredConsents = serializers.SerializerMethodField()

    class Meta:
        model = PaymentProduct
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "productType",
            "accessMode",
            "requiredConsents",
            "prices",
        )

    @extend_schema_field(PaymentCheckoutConsentDefinitionSerializer(many=True))
    def get_requiredConsents(self, product):
        return PaymentCheckoutConsentDefinitionSerializer(
            get_required_checkout_consents(product),
            many=True,
        ).data


class PaymentCheckoutConsentSerializer(serializers.ModelSerializer):
    consentType = serializers.CharField(source="consent_type")
    acceptedAt = serializers.DateTimeField(source="accepted_at")

    class Meta:
        model = PaymentCheckoutConsent
        fields = (
            "uuid",
            "consentType",
            "version",
            "label",
            "statement",
            "acceptedAt",
        )


class PaymentOrderLineSerializer(serializers.ModelSerializer):
    lineKey = serializers.CharField(source="line_key")
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    priceCode = serializers.CharField(source="price.code", allow_null=True)
    unitAmount = serializers.IntegerField(source="unit_amount")
    totalAmount = serializers.IntegerField(source="total_amount")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)

    class Meta:
        model = PaymentOrderLine
        fields = (
            "uuid",
            "lineKey",
            "productCode",
            "productName",
            "priceCode",
            "label",
            "quantity",
            "unitAmount",
            "totalAmount",
            "currency",
            "sourceType",
            "sourceId",
        )


class PaymentRefundSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    orderUuid = serializers.UUIDField(source="order.uuid", allow_null=True)
    transactionUuid = serializers.UUIDField(source="transaction.uuid", allow_null=True)
    providerReference = serializers.CharField(source="provider_reference")
    refundType = serializers.CharField(source="refund_type")
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentRefund
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "orderUuid",
            "transactionUuid",
            "provider",
            "providerReference",
            "status",
            "refundType",
            "amount",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "currency",
            "reason",
            "processedAt",
            "createdAt",
        )


class PaymentPromotionRedemptionSerializer(serializers.ModelSerializer):
    promotionCode = serializers.CharField(source="promotion_code.code")
    promotionName = serializers.CharField(source="promotion_code.name")
    checkoutSessionUuid = serializers.SerializerMethodField()
    bonusEntitlementUuid = serializers.SerializerMethodField()
    originalAmount = serializers.IntegerField(source="original_amount")
    discountAmount = serializers.IntegerField(source="discount_amount")
    finalAmount = serializers.IntegerField(source="final_amount")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    redeemedAt = serializers.DateTimeField(source="redeemed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    def get_checkoutSessionUuid(self, redemption) -> UUID | None:
        if redemption.checkout_session_id is None:
            return None
        return redemption.checkout_session.uuid

    def get_bonusEntitlementUuid(self, redemption) -> UUID | None:
        if redemption.bonus_entitlement_id is None:
            return None
        return redemption.bonus_entitlement.uuid

    class Meta:
        model = PaymentPromotionRedemption
        fields: tuple[str, ...] = (
            "uuid",
            "promotionCode",
            "promotionName",
            "checkoutSessionUuid",
            "bonusEntitlementUuid",
            "status",
            "originalAmount",
            "discountAmount",
            "finalAmount",
            "currency",
            "sourceType",
            "sourceId",
            "redeemedAt",
            "createdAt",
        )


class PaymentBillingDocumentSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    orderUuid = serializers.UUIDField(source="order.uuid", allow_null=True)
    documentType = serializers.CharField(source="document_type")
    buyerName = serializers.CharField(source="buyer_name")
    buyerTaxId = serializers.CharField(source="buyer_tax_id", allow_blank=True)
    buyerEmail = serializers.EmailField(source="buyer_email", allow_blank=True)
    sellerName = serializers.CharField(source="seller_name", allow_blank=True)
    issueDate = serializers.DateField(source="issue_date")
    saleDate = serializers.DateField(source="sale_date")
    providerReference = serializers.CharField(
        source="provider_reference",
        allow_blank=True,
    )
    downloadUrl = serializers.CharField(source="download_url", allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at")
    # the document is a working document ahead of the real
    # invoice-with-company-data workflow (docs/backlog/finanse/00-spec-platnosci.md),
    # so the client can say so instead of reading like a finished one.
    demoDocument = serializers.SerializerMethodField()

    def get_demoDocument(self, document) -> bool:
        metadata = document.metadata
        if not isinstance(metadata, dict):
            return False
        return bool(metadata.get("demoDocument"))

    class Meta:
        model = PaymentBillingDocument
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "orderUuid",
            "documentType",
            "status",
            "number",
            "buyerName",
            "buyerTaxId",
            "buyerEmail",
            "sellerName",
            "issueDate",
            "saleDate",
            "amount",
            "currency",
            "providerReference",
            "downloadUrl",
            "createdAt",
            "demoDocument",
        )


class PaymentEntitlementSerializer(serializers.ModelSerializer):
    startsAt = serializers.DateTimeField(source="starts_at")
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    productCode = serializers.CharField(source="product.code", allow_null=True)
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid", allow_null=True)
    grantSource = serializers.CharField(source="grant_source")
    # Whether theory honours it now; `status` alone stays ACTIVE past the end of a grant.
    isActive = serializers.SerializerMethodField()

    class Meta:
        model = PaymentEntitlement
        fields: tuple[str, ...] = (
            "uuid",
            "code",
            "label",
            "status",
            "startsAt",
            "expiresAt",
            "productCode",
            "checkoutSessionUuid",
            "grantSource",
            "isActive",
        )

    def get_isActive(self, entitlement) -> bool:
        return entitlement_is_active(entitlement, timezone.now())


# The owner never sees who granted access or the note they wrote; the operator does.
class PaymentAdminEntitlementSerializer(PaymentEntitlementSerializer):
    grantReason = serializers.CharField(source="grant_reason", allow_blank=True)
    grantReference = serializers.CharField(source="grant_reference", allow_blank=True)
    grantedByEmail = serializers.EmailField(source="granted_by.email", allow_null=True)

    class Meta(PaymentEntitlementSerializer.Meta):
        fields = (
            *(name for name in PaymentEntitlementSerializer.Meta.fields if name != "isActive"),
            "grantReason",
            "grantReference",
            "grantedByEmail",
            "isActive",
        )


# Read side of `ActivationWindowFields` plus the timestamps, for the admin payloads built on it.
class ActivationWindowSerializer(serializers.ModelSerializer):
    startsAt = serializers.DateTimeField(source="starts_at")
    endsAt = serializers.DateTimeField(source="ends_at", allow_null=True)
    isActive = serializers.BooleanField(source="is_active")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")
