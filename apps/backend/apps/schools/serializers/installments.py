from rest_framework import serializers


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
    paidAmount = serializers.IntegerField()
    outstandingAmount = serializers.IntegerField()
    overdueCount = serializers.IntegerField()
    overdueAmount = serializers.IntegerField()
    blocksScheduling = serializers.BooleanField()


class CourseInstallmentCreateSerializer(serializers.Serializer):
    amount = serializers.IntegerField(min_value=1)
    dueOn = serializers.DateField()
    note = serializers.CharField(max_length=255, required=False, allow_blank=True)
