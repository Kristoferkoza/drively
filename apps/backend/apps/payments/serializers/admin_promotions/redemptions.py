from rest_framework import serializers

from apps.payments.serializers import PaymentPromotionRedemptionSerializer


class PaymentAdminPromotionRedemptionSerializer(PaymentPromotionRedemptionSerializer):
    userEmail = serializers.EmailField(source="user.email", read_only=True)
    checkoutProviderReference = serializers.SerializerMethodField()

    class Meta(PaymentPromotionRedemptionSerializer.Meta):
        fields = (
            *PaymentPromotionRedemptionSerializer.Meta.fields,
            "userEmail",
            "checkoutProviderReference",
        )

    def get_checkoutProviderReference(self, redemption) -> str:
        if redemption.checkout_session_id is None:
            return ""
        return redemption.checkout_session.provider_reference
