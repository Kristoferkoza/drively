from rest_framework import serializers

from ..operations import get_payment_operations_summary


class PaymentOperationsTotalsSerializer(serializers.Serializer):
    pendingCheckoutCount = serializers.IntegerField(min_value=0)
    overdueCheckoutCount = serializers.IntegerField(min_value=0)
    staleCheckoutCount = serializers.IntegerField(min_value=0)
    pendingProviderEventCount = serializers.IntegerField(min_value=0)
    skippedProviderEventCount = serializers.IntegerField(min_value=0)
    openComplaintCount = serializers.IntegerField(min_value=0)
    refundAttentionCount = serializers.IntegerField(min_value=0)
    pastDueSubscriptionCount = serializers.IntegerField(min_value=0)
    recentFailedCheckoutCount = serializers.IntegerField(min_value=0)


class PaymentOperationsSectionSerializer(serializers.Serializer):
    code = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    severity = serializers.ChoiceField(
        choices=(
            ("success", "OK"),
            ("warning", "Ostrzeżenie"),
            ("critical", "Krytyczne"),
        )
    )
    count = serializers.IntegerField(min_value=0)
    actionLabel = serializers.CharField(allow_blank=True)
    actionUrl = serializers.CharField(allow_blank=True)


class PaymentOperationsSummarySerializer(serializers.Serializer):
    generatedAt = serializers.DateTimeField()
    staleCheckoutMinutes = serializers.IntegerField(min_value=1)
    recentFailureDays = serializers.IntegerField(min_value=1)
    totals = PaymentOperationsTotalsSerializer()
    sections = PaymentOperationsSectionSerializer(many=True)


def serialize_payment_operations_summary():
    return get_payment_operations_summary()
