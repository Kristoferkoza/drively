from rest_framework import serializers


class TrainingRegisterEntrySerializer(serializers.Serializer):
    ordinal = serializers.IntegerField(min_value=1)
    registerYear = serializers.IntegerField(allow_null=True)
    enrollmentUuid = serializers.UUIDField()
    fullName = serializers.CharField()
    birthDate = serializers.DateField(allow_null=True)
    pkkNumber = serializers.CharField(allow_blank=True)
    category = serializers.CharField()
    courseLabel = serializers.CharField(allow_blank=True)
    startedAt = serializers.DateField(allow_null=True)
    instructorName = serializers.CharField(allow_blank=True)
    instructorRecordNumber = serializers.CharField(allow_blank=True)
    theoryHours = serializers.IntegerField(allow_null=True)
    practiceHours = serializers.DecimalField(max_digits=6, decimal_places=2, allow_null=True)
    closedAt = serializers.DateTimeField(allow_null=True)
    closureReason = serializers.CharField(allow_blank=True)
    closureReasonLabel = serializers.CharField(allow_blank=True)
    isClosed = serializers.BooleanField()


class TrainingRegisterSummarySerializer(serializers.Serializer):
    totalCount = serializers.IntegerField(min_value=0)
    closedCount = serializers.IntegerField(min_value=0)
    openCount = serializers.IntegerField(min_value=0)


class TrainingRegisterSerializer(serializers.Serializer):
    schoolName = serializers.CharField()
    legalBasis = serializers.CharField()
    registerVersion = serializers.CharField()
    year = serializers.IntegerField(allow_null=True)
    availableYears = serializers.ListField(child=serializers.IntegerField())
    entries = TrainingRegisterEntrySerializer(many=True)
    summary = TrainingRegisterSummarySerializer()
