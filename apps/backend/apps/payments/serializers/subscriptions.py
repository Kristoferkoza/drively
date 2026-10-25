from rest_framework import serializers

from ..exceptions import PaymentCheckoutError
from ..models import PaymentSubscription
from ..subscriptions import can_cancel_subscription, cancel_subscription_at_period_end


class PaymentSubscriptionSerializer(serializers.ModelSerializer):
    productCode = serializers.CharField(source="product.code")
    productName = serializers.CharField(source="product.name")
    productType = serializers.CharField(source="product.product_type")
    priceCode = serializers.CharField(source="price.code")
    priceLabel = serializers.CharField(source="price.label")
    checkoutSessionUuid = serializers.UUIDField(source="checkout_session.uuid")
    currentPeriodStart = serializers.DateTimeField(source="current_period_start")
    currentPeriodEnd = serializers.DateTimeField(source="current_period_end")
    cancelAtPeriodEnd = serializers.BooleanField(source="cancel_at_period_end")
    canCancel = serializers.SerializerMethodField()
    cancelledAt = serializers.DateTimeField(source="cancelled_at", allow_null=True)
    cancellationReason = serializers.CharField(source="cancellation_reason", allow_blank=True)
    cancellationEffectiveAt = serializers.SerializerMethodField()
    cancellationPolicy = serializers.SerializerMethodField()
    refundCreated = serializers.SerializerMethodField()
    amount = serializers.IntegerField(source="price.amount")
    currency = serializers.CharField(source="price.currency")
    billingPeriod = serializers.CharField(source="price.billing_period")

    class Meta:
        model = PaymentSubscription
        fields = (
            "uuid",
            "productCode",
            "productName",
            "productType",
            "priceCode",
            "priceLabel",
            "checkoutSessionUuid",
            "status",
            "currentPeriodStart",
            "currentPeriodEnd",
            "cancelAtPeriodEnd",
            "canCancel",
            "cancelledAt",
            "cancellationReason",
            "cancellationEffectiveAt",
            "cancellationPolicy",
            "refundCreated",
            "amount",
            "currency",
            "billingPeriod",
        )

    def get_canCancel(self, subscription) -> bool:
        return can_cancel_subscription(subscription)

    def get_cancellationEffectiveAt(self, subscription) -> str | None:
        if not subscription.cancel_at_period_end:
            return None
        return serializers.DateTimeField().to_representation(subscription.current_period_end)

    def get_cancellationPolicy(self, subscription) -> str:
        return (subscription.metadata or {}).get(
            "cancellationPolicy",
            "access_until_period_end_no_refund",
        )

    def get_refundCreated(self, subscription) -> bool:
        return bool((subscription.metadata or {}).get("refundCreated", False))


class PaymentSubscriptionCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=255, required=False, allow_blank=True)

    def save(self, **kwargs):
        request = self.context["request"]
        subscription_uuid = self.context["subscription_uuid"]
        try:
            return cancel_subscription_at_period_end(
                user=request.user,
                subscription_uuid=subscription_uuid,
                reason=self.validated_data.get("reason", ""),
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError(str(exc), code=exc.get_codes()) from exc
