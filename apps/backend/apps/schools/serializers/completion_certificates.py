from .common import serializers


class TrainingCompletionCertificateSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    number = serializers.CharField()
    issuedAt = serializers.DateTimeField(source="issued_at")
    issuedByName = serializers.SerializerMethodField()

    def get_issuedByName(self, obj) -> str:
        user = obj.issued_by
        if user is None:
            return ""
        return f"{user.first_name} {user.last_name}".strip() or user.email


class TrainingCompletionRequirementSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    met = serializers.BooleanField()


class TrainingCompletionSnapshotSerializer(serializers.Serializer):
    theoryDone = serializers.CharField()
    theoryRequired = serializers.CharField()
    theoryAttendancePercent = serializers.IntegerField()
    practiceDone = serializers.CharField()
    practiceRequired = serializers.CharField()
    internalTheoryExamPassed = serializers.BooleanField()
    internalPracticalExamPassed = serializers.BooleanField()


class TrainingCompletionCertificateStateSerializer(serializers.Serializer):
    """Whether the certificate may be issued, and the one that already was."""

    # Whether *this* membership may sign it (art. 27: the school manager does).
    canIssue = serializers.BooleanField()
    eligible = serializers.BooleanField()
    requirements = TrainingCompletionRequirementSerializer(many=True)
    snapshot = TrainingCompletionSnapshotSerializer()
    certificate = TrainingCompletionCertificateSerializer(allow_null=True)
