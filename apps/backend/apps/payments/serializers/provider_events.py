from rest_framework import serializers

from ..checkout_lifecycle import process_demo_checkout_webhook_event
from ..choices import PaymentProviderEventType
from ..demo_provider import get_latest_transaction_for_session
from ..exceptions import PaymentCheckoutError
from ..models import PaymentProviderEvent


class PaymentProviderEventSerializer(serializers.ModelSerializer):
    eventId = serializers.CharField(source="event_id")
    eventType = serializers.CharField(source="event_type")
    checkoutSessionUuid = serializers.UUIDField(
        source="checkout_session.uuid",
        allow_null=True,
    )
    transactionUuid = serializers.UUIDField(source="transaction.uuid", allow_null=True)
    checkoutStatus = serializers.SerializerMethodField()
    latestTransactionStatus = serializers.SerializerMethodField()
    processedAt = serializers.DateTimeField(source="processed_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = PaymentProviderEvent
        fields = (
            "uuid",
            "provider",
            "eventId",
            "eventType",
            "status",
            "checkoutSessionUuid",
            "transactionUuid",
            "checkoutStatus",
            "latestTransactionStatus",
            "processedAt",
            "error",
            "createdAt",
        )

    def get_checkoutStatus(self, event):
        if event.checkout_session_id is None:
            return None
        return event.checkout_session.status

    def get_latestTransactionStatus(self, event):
        if event.checkout_session_id is None:
            return None
        transaction = get_latest_transaction_for_session(event.checkout_session)
        return transaction.status if transaction else None


class PaymentDemoWebhookSerializer(serializers.Serializer):
    eventId = serializers.CharField(max_length=160)
    eventType = serializers.ChoiceField(
        choices=(
            PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            PaymentProviderEventType.CHECKOUT_FAILED,
            PaymentProviderEventType.CHECKOUT_CANCELLED,
            PaymentProviderEventType.CHECKOUT_EXPIRED,
        )
    )
    providerReference = serializers.CharField(max_length=120)
    payload = serializers.DictField(required=False)

    def save(self, **kwargs):
        try:
            return process_demo_checkout_webhook_event(
                event_id=self.validated_data["eventId"],
                event_type=self.validated_data["eventType"],
                provider_reference=self.validated_data["providerReference"],
                payload=self.validated_data.get("payload", {}),
            )
        except PaymentCheckoutError as exc:
            raise serializers.ValidationError({"nonFieldErrors": [str(exc)]}) from exc
