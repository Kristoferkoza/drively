from rest_framework import serializers

from ..entitlements import get_theory_access_status


class PaymentAccessSummarySerializer(serializers.Serializer):
    hasTheoryAccess = serializers.BooleanField()
    hasPremiumAccess = serializers.BooleanField()
    freeExamAttemptsPerDay = serializers.IntegerField()
    freeExamAttemptsRemainingToday = serializers.IntegerField()
    canCreateExamSession = serializers.BooleanField()
    canUseAcceleratedExam = serializers.BooleanField()
    theoryAccessExpiresAt = serializers.DateTimeField(allow_null=True)
    premiumAccessExpiresAt = serializers.DateTimeField(allow_null=True)


class PaymentAccessSummaryResponseSerializer(serializers.Serializer):
    theory = PaymentAccessSummarySerializer()


def serialize_payment_access_summary(user):
    return {"theory": get_theory_access_status(user)}
