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
    firstSession = AuthorityReportSessionSerializer(allow_null=True)
    participants = AuthorityReportParticipantSerializer(many=True)


class AuthorityReportExamSerializer(serializers.Serializer):
    examUuid = serializers.UUIDField()
    fullName = serializers.CharField()
    category = serializers.CharField()
    type = serializers.CharField()
    scheduledAt = serializers.DateTimeField(allow_null=True)


class AuthorityInternalExamReportSerializer(serializers.Serializer):
    schoolName = serializers.CharField()
    generatedAt = serializers.DateTimeField()
    reportVersion = serializers.CharField()
    legalBasis = serializers.CharField()
    exams = AuthorityReportExamSerializer(many=True)


class AuthorityCompletedParticipantSerializer(AuthorityReportParticipantSerializer):
    closedAt = serializers.DateTimeField()
    closureReasonLabel = serializers.CharField(allow_blank=True)
    reportingDeadline = serializers.DateTimeField()
    daysLeft = serializers.IntegerField()
    isOverdue = serializers.BooleanField()


class AuthorityCompletedParticipantsReportSerializer(serializers.Serializer):
    schoolName = serializers.CharField()
    generatedAt = serializers.DateTimeField()
    reportVersion = serializers.CharField()
    legalBasis = serializers.CharField()
    reportingWindowDays = serializers.IntegerField()
    lookbackDays = serializers.IntegerField()
    participants = AuthorityCompletedParticipantSerializer(many=True)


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
    deadline = serializers.CharField()
    categories = AuthorityAnnualCategorySerializer(many=True)
    startedTotal = serializers.IntegerField()
    closedTotal = serializers.IntegerField()
