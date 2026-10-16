from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.common.date_fields import BoundedDateField


class CourseInstallmentSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    amount = serializers.IntegerField()
    dueOn = serializers.DateField()
    paidAt = serializers.DateTimeField(allow_null=True)
    note = serializers.CharField(allow_blank=True)
    isPaid = serializers.BooleanField()
    isOverdue = serializers.BooleanField()


class CourseInstallmentSummarySerializer(serializers.Serializer):
    installments = CourseInstallmentSerializer(many=True)
    totalAmount = serializers.IntegerField()
    scheduledAmount = serializers.IntegerField()
    unscheduledAmount = serializers.IntegerField()
    paidAmount = serializers.IntegerField()
    outstandingAmount = serializers.IntegerField()
    overdueCount = serializers.IntegerField()
    overdueAmount = serializers.IntegerField()
    blocksScheduling = serializers.BooleanField()


class CourseInstallmentCreateSerializer(serializers.Serializer):
    # Reused for agreeing a new instalment and for correcting one.
    amount = serializers.IntegerField(min_value=1, max_value=INTEGER_CEILING)
    dueOn = BoundedDateField()
    note = serializers.CharField(max_length=255, required=False, allow_blank=True)
