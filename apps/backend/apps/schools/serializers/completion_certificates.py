from rest_framework import serializers

from .document_templates import DocumentTemplateSerializer


class TrainingCompletionCertificateSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    number = serializers.CharField()
    issuedAt = serializers.DateTimeField(source="issued_at")
    issuedByName = serializers.SerializerMethodField()

    def get_issuedByName(self, obj) -> str:
        # The name the print carries, frozen at issue.
        return obj.issued_details["issuedByName"]


class TrainingCompletionRequirementSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    met = serializers.BooleanField()


class TrainingCompletionSnapshotSerializer(serializers.Serializer):
    theoryDone = serializers.CharField()
    theoryRequired = serializers.CharField()
    firstAidDone = serializers.CharField()
    firstAidRequired = serializers.CharField()
    theoryAttendancePercent = serializers.IntegerField()
    theorySourceLabel = serializers.CharField(allow_blank=True)
    theoryExemptStateExam = serializers.BooleanField()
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


class CompletionCertificateDocumentSchoolSerializer(serializers.Serializer):
    name = serializers.CharField()
    city = serializers.CharField(allow_blank=True)
    street = serializers.CharField(allow_blank=True)
    registryNumber = serializers.CharField(allow_blank=True)


class CompletionCertificateDocumentStudentSerializer(serializers.Serializer):
    fullName = serializers.CharField()
    birthDate = serializers.DateField(allow_null=True)


class CompletionCertificateDocumentTrainingSerializer(serializers.Serializer):
    category = serializers.CharField()
    courseLabel = serializers.CharField(allow_blank=True)
    startedAt = serializers.DateField(allow_null=True)
    closedAt = serializers.DateTimeField(allow_null=True)
    theoryHours = serializers.CharField(allow_blank=True)
    # Blank on a certificate whose snapshot predates the first aid hours.
    firstAidHours = serializers.CharField(allow_blank=True)
    practiceHours = serializers.CharField(allow_blank=True)
    theoryAttendancePercent = serializers.IntegerField()
    theorySourceLabel = serializers.CharField(allow_blank=True)


class CompletionCertificateDocumentSerializer(serializers.Serializer):
    number = serializers.CharField()
    issuedAt = serializers.DateTimeField()
    issuedByName = serializers.CharField(allow_blank=True)
    template = DocumentTemplateSerializer()
    templateVersion = serializers.CharField()
    legalBasis = serializers.CharField()
    school = CompletionCertificateDocumentSchoolSerializer()
    student = CompletionCertificateDocumentStudentSerializer()
    training = CompletionCertificateDocumentTrainingSerializer()
