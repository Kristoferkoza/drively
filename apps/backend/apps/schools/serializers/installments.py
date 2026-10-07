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
    scheduledAmount = serializers.IntegerField()
    unscheduledAmount = serializers.IntegerField()
    paidAmount = serializers.IntegerField()
    outstandingAmount = serializers.IntegerField()
    overdueCount = serializers.IntegerField()
    overdueAmount = serializers.IntegerField()
    blocksScheduling = serializers.BooleanField()


class CourseInstallmentCreateSerializer(serializers.Serializer):
    # Reused for agreeing a new instalment and for correcting one, and the
    # ceiling matches the column so an oversized amount is a 400 rather than an
    # unhandled overflow.
    amount = serializers.IntegerField(min_value=1, max_value=2_147_483_647)
    dueOn = serializers.DateField()
    note = serializers.CharField(max_length=255, required=False, allow_blank=True)
