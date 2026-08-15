from rest_framework import serializers


class InstructorSettlementRowSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    instructorName = serializers.CharField()
    lessonCount = serializers.IntegerField()
    hours = serializers.DecimalField(max_digits=8, decimal_places=2)
    hourlyRate = serializers.IntegerField(allow_null=True)
    amount = serializers.IntegerField(allow_null=True)
    rateMissing = serializers.BooleanField()


class InstructorSettlementsSerializer(serializers.Serializer):
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    showAmounts = serializers.BooleanField()
    rows = InstructorSettlementRowSerializer(many=True)
    totalHours = serializers.DecimalField(max_digits=10, decimal_places=2)
    totalAmount = serializers.IntegerField(allow_null=True)


class InstructorHourlyRateSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    hourlyRate = serializers.IntegerField(min_value=0, allow_null=True)
