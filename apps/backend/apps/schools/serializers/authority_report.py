from .common import serializers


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
