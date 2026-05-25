from .common import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseRequirementStatus,
    get_requirement_status,
    serializers,
    timezone,
)
from .documents import CourseDocumentSerializer


class CourseReadinessItemSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    status = serializers.ChoiceField(choices=("COMPLETED", "MISSING", "NOT_REQUIRED"))
    required = serializers.BooleanField()
    automatic = serializers.BooleanField()


class CourseReadinessManualSerializer(serializers.ModelSerializer):
    pkkNumber = serializers.CharField(source="pkk_number", allow_blank=True)
    pkkCompleted = serializers.BooleanField(source="pkk_completed")
    medicalCertificateCompleted = serializers.BooleanField(source="medical_certificate_completed")
    guardianConsentCompleted = serializers.BooleanField(source="guardian_consent_completed")
    psychologicalCertificateCompleted = serializers.BooleanField(
        source="psychological_certificate_completed"
    )
    theoryCompleted = serializers.BooleanField(source="theory_completed")
    theoryPassedInWord = serializers.BooleanField(source="theory_passed_in_word")
    firstAidCompleted = serializers.BooleanField(source="first_aid_completed")
    internalExamRequired = serializers.BooleanField(source="internal_exam_required")
    internalTheoryExamPassed = serializers.BooleanField(source="internal_theory_exam_passed")
    internalPracticalExamPassed = serializers.BooleanField(source="internal_practical_exam_passed")

    class Meta:
        model = CourseRequirementStatus
        fields = (
            "pkkNumber",
            "pkkCompleted",
            "medicalCertificateCompleted",
            "guardianConsentCompleted",
            "psychologicalCertificateCompleted",
            "theoryCompleted",
            "theoryPassedInWord",
            "firstAidCompleted",
            "internalExamRequired",
            "internalTheoryExamPassed",
            "internalPracticalExamPassed",
        )


class CourseReadinessSerializer(serializers.Serializer):
    status = serializers.CharField()
    badgeLabel = serializers.CharField()
    theoryExamReady = serializers.BooleanField()
    practicalExamReady = serializers.BooleanField()
    guardianConsentRequired = serializers.BooleanField()
    psychologicalCertificateRequired = serializers.BooleanField()
    pkkNumber = serializers.CharField(allow_blank=True)
    notes = serializers.CharField(allow_blank=True)
    updatedAt = serializers.DateTimeField(allow_null=True)
    items = CourseReadinessItemSerializer(many=True)
    documents = CourseDocumentSerializer(many=True)
    manual = CourseReadinessManualSerializer()


class CourseReadinessUpdateSerializer(serializers.Serializer):
    pkkNumber = serializers.CharField(required=False, allow_blank=True, max_length=32)
    pkkCompleted = serializers.BooleanField(required=False)
    medicalCertificateCompleted = serializers.BooleanField(required=False)
    guardianConsentCompleted = serializers.BooleanField(required=False)
    psychologicalCertificateCompleted = serializers.BooleanField(required=False)
    theoryCompleted = serializers.BooleanField(required=False)
    theoryPassedInWord = serializers.BooleanField(required=False)
    firstAidCompleted = serializers.BooleanField(required=False)
    internalExamRequired = serializers.BooleanField(required=False)
    internalTheoryExamPassed = serializers.BooleanField(required=False)
    internalPracticalExamPassed = serializers.BooleanField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    FIELD_MAP = {
        "pkkNumber": "pkk_number",
        "pkkCompleted": "pkk_completed",
        "medicalCertificateCompleted": "medical_certificate_completed",
        "guardianConsentCompleted": "guardian_consent_completed",
        "psychologicalCertificateCompleted": "psychological_certificate_completed",
        "theoryCompleted": "theory_completed",
        "theoryPassedInWord": "theory_passed_in_word",
        "firstAidCompleted": "first_aid_completed",
        "internalExamRequired": "internal_exam_required",
        "internalTheoryExamPassed": "internal_theory_exam_passed",
        "internalPracticalExamPassed": "internal_practical_exam_passed",
        "notes": "notes",
    }

    DOCUMENT_FIELD_MAP = {
        "pkkCompleted": CourseDocumentType.PKK,
        "medicalCertificateCompleted": CourseDocumentType.MEDICAL_CERTIFICATE,
        "guardianConsentCompleted": CourseDocumentType.GUARDIAN_CONSENT,
        "psychologicalCertificateCompleted": (
            CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE
        ),
    }

    def save(self, *, enrollment, updated_by):
        requirement_status = get_requirement_status(enrollment)
        for input_key, model_field in self.FIELD_MAP.items():
            if input_key in self.validated_data:
                setattr(requirement_status, model_field, self.validated_data[input_key])

        requirement_status.updated_by = updated_by
        requirement_status.save()

        for input_key, document_type in self.DOCUMENT_FIELD_MAP.items():
            if input_key not in self.validated_data:
                continue

            completed = self.validated_data[input_key]
            document_status = (
                CourseDocumentStatus.ACCEPTED
                if completed
                else CourseDocumentStatus.MISSING
            )
            document, _ = CourseDocument.objects.get_or_create(
                enrollment=enrollment,
                type=document_type,
            )
            document.status = document_status
            if input_key == "pkkCompleted":
                document.document_number = requirement_status.pkk_number
            document.verified_by = updated_by if completed else None
            document.verified_at = timezone.now() if completed else None
            document.save()

        return requirement_status
