from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING

from ..checkout_lifecycle import manually_resolve_checkout_session
from ..choices import CheckoutSessionStatus, PaymentRefundStatus, PaymentRefundType
from ..models import PaymentOrder, PaymentTransaction
from ..refund_resolution import manually_resolve_refund
from ..refunds import create_refund_for_session, get_refundable_amount_for_session
from .base import PaymentOrderLineSerializer


class PaymentAdminOrderSerializer(serializers.ModelSerializer):
    userEmail = serializers.EmailField(source="user.email")
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    checkoutStatus = serializers.CharField(source="checkout_session.status")
    sourceType = serializers.CharField(source="source_type", allow_blank=True)
    sourceId = serializers.CharField(source="source_id", allow_blank=True)
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    platformFeeAmount = serializers.IntegerField(source="platform_fee_amount")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    sellerAmount = serializers.IntegerField(source="seller_amount")
    paidAt = serializers.DateTimeField(source="paid_at", allow_null=True)
    closedAt = serializers.DateTimeField(source="closed_at", allow_null=True)
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    lines = PaymentOrderLineSerializer(many=True)

    class Meta:
        model = PaymentOrder
        fields = (
            "uuid",
            "userEmail",
            "checkoutSessionUuid",
            "checkoutStatus",
            "status",
            "amount",
            "currency",
            "platformFeeAmount",
            "providerFeeAmount",
            "sellerAmount",
            "sourceType",
            "sourceId",
            "sourceLabel",
            "lines",
            "paidAt",
            "closedAt",
            "expiresAt",
            "createdAt",
        )


class PaymentAdminTransactionSerializer(serializers.ModelSerializer):
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    checkoutStatus = serializers.CharField(source="checkout_session.status")
    userEmail = serializers.EmailField(source="checkout_session.user.email")
    productCode = serializers.CharField(source="checkout_session.product.code")
    providerReference = serializers.CharField(source="provider_reference")
    providerFeeAmount = serializers.IntegerField(source="provider_fee_amount")
    failureReason = serializers.CharField(source="failure_reason", allow_blank=True)
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentTransaction
        fields = (
            "uuid",
            "checkoutSessionUuid",
            "checkoutStatus",
            "userEmail",
            "productCode",
            "provider",
            "providerReference",
            "status",
            "amount",
            "providerFeeAmount",
            "currency",
            "failureReason",
            "processedAt",
            "createdAt",
        )


class PaymentAdminCheckoutResolveSerializer(serializers.Serializer):
    targetStatus = serializers.ChoiceField(
        choices=(
            (CheckoutSessionStatus.SUCCEEDED, CheckoutSessionStatus.SUCCEEDED.label),
            (CheckoutSessionStatus.FAILED, CheckoutSessionStatus.FAILED.label),
            (CheckoutSessionStatus.CANCELLED, CheckoutSessionStatus.CANCELLED.label),
            (CheckoutSessionStatus.EXPIRED, CheckoutSessionStatus.EXPIRED.label),
        )
    )
    reason = serializers.CharField(
        max_length=4000,
        trim_whitespace=True,
    )

    def validate_reason(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Podaj powód ręcznej zmiany statusu płatności.", code="reason_required"
            )
        return value

    def save(self, **kwargs):
        return manually_resolve_checkout_session(
            session=self.context["checkout_session"],
            target_status=self.validated_data["targetStatus"],
            reason=self.validated_data["reason"],
            actor=self.context["request"].user,
        )


class PaymentAdminRefundCreateSerializer(serializers.Serializer):
    refundType = serializers.ChoiceField(choices=PaymentRefundType.choices)
    amount = serializers.IntegerField(
        min_value=1,
        max_value=INTEGER_CEILING,
        required=False,
        allow_null=True,
    )
    reason = serializers.CharField(
        max_length=4000,
        trim_whitespace=True,
    )

    def validate_reason(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Podaj powód ręcznego zwrotu płatności.", code="reason_required"
            )
        return value

    def validate(self, attrs):
        checkout_session = self.context["checkout_session"]
        requested_amount = attrs.get("amount")
        refundable_amount = get_refundable_amount_for_session(checkout_session)
        if requested_amount is not None and requested_amount > refundable_amount:
            raise serializers.ValidationError(
                {"amount": ["Kwota zwrotu przekracza dostępną kwotę płatności."]},
                code="refund_amount_exceeds_payment",
            )
        return attrs

    def save(self, **kwargs):
        refund = create_refund_for_session(
            session=self.context["checkout_session"],
            refund_type=self.validated_data["refundType"],
            amount=self.validated_data.get("amount"),
            reason=self.validated_data["reason"],
        )
        metadata = dict(refund.metadata or {})
        metadata["createdByAdmin"] = {
            "userId": self.context["request"].user.id,
            "email": self.context["request"].user.email,
        }
        refund.metadata = metadata
        refund.save(update_fields=("metadata", "updated_at"))
        return refund


class PaymentAdminRefundResolveSerializer(serializers.Serializer):
    targetStatus = serializers.ChoiceField(
        choices=(
            (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.SUCCEEDED.label),
            (PaymentRefundStatus.FAILED, PaymentRefundStatus.FAILED.label),
        )
    )
    reason = serializers.CharField(
        max_length=4000,
        trim_whitespace=True,
    )

    def validate_reason(self, value):
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Podaj powód ręcznego rozstrzygnięcia zwrotu.", code="reason_required"
            )
        return value

    def save(self, **kwargs):
        return manually_resolve_refund(
            refund=self.context["refund"],
            target_status=self.validated_data["targetStatus"],
            reason=self.validated_data["reason"],
            actor=self.context["request"].user,
        )
