from rest_framework import serializers


class AuthorityReportParticipantSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField()
    fullName = serializers.CharField()
    category = serializers.CharField()
    startedAt = serializers.DateField(allow_null=True)


class AuthorityReportSessionSerializer(serializers.Serializer):
    topic = serializers.CharField()
    location = serializers.CharField()
    startsAt = serializers.DateTimeField()


class AuthorityParticipantsReportSerializer(serializers.Serializer):
    schoolName = serializers.CharField()
    generatedAt = serializers.DateTimeField()
    reportVersion = serializers.CharField()
    legalBasis = serializers.CharField()
    intakeFrom = serializers.DateField(allow_null=True)
    intakeTo = serializers.DateField(allow_null=True)
    participantCount = serializers.IntegerField()
    firstSession = AuthorityReportSessionSerializer(allow_null=True)
    participants = AuthorityReportParticipantSerializer(many=True)


class AuthorityAnnualCategorySerializer(serializers.Serializer):
    category = serializers.CharField()
    startedCount = serializers.IntegerField()
    closedCount = serializers.IntegerField()
    completedCount = serializers.IntegerField()
    interruptedCount = serializers.IntegerField()


class AuthorityAnnualReportSerializer(serializers.Serializer):
    schoolName = serializers.CharField()
    generatedAt = serializers.DateTimeField()
    reportVersion = serializers.CharField()
    legalBasis = serializers.CharField()
    year = serializers.IntegerField()
    deadline = serializers.DateField()
    availableYears = serializers.ListField(child=serializers.IntegerField())
    categories = AuthorityAnnualCategorySerializer(many=True)
    startedTotal = serializers.IntegerField()
    closedTotal = serializers.IntegerField()
