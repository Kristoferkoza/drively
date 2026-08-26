from rest_framework import serializers

from ..models import CourseRequirementStatus
from ..services.candidate_profile import read_for as read_candidate_profile_for
from ..services.readiness import update_manual_readiness
from .documents import CourseDocumentSerializer


class CourseReadinessItemSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    status = serializers.ChoiceField(choices=("COMPLETED", "MISSING", "NOT_REQUIRED"))
    required = serializers.BooleanField()
    automatic = serializers.BooleanField()


class CourseReadinessManualSerializer(serializers.ModelSerializer):
    # The number and the whereabouts come from the candidate profile, which owns
    # them (§ 8), but the payload keeps its shape so the panel is unchanged.
    # Method fields, not dotted sources: the profile is null until the office
    # issues one, and a dotted source walks into that null.
    pkkNumber = serializers.SerializerMethodField()
    pkkCompleted = serializers.BooleanField(source="pkk_completed")
    # Read as timestamps, written as ticks (see CourseReadinessUpdateSerializer):
    # the office needs to see *when* the profile went back, and the front desk
    # asks "where is this PKK now" (L26-FRM-03).
    pkkDownloadedAt = serializers.SerializerMethodField()
    pkkReturnedAt = serializers.SerializerMethodField()

    def get_pkkNumber(self, status) -> str:
        profile = read_candidate_profile_for(status)
        return profile.pkk_number if profile else ""

    def get_pkkDownloadedAt(self, status):
        profile = read_candidate_profile_for(status)
        return profile.blocked_at if profile else None

    def get_pkkReturnedAt(self, status):
        profile = read_candidate_profile_for(status)
        return profile.released_at if profile else None

    medicalCertificateCompleted = serializers.BooleanField(source="medical_certificate_completed")
    # QA-WEB-031: the same "when does this stop being valid" signal the school
    # already tracks for an instructor's medical exam and a vehicle's
    # inspection, applied to the candidate's own certificate. Nullable: a
    # school that does not track the date leaves it empty and gets no alert
    # for it, rather than a false one.
    medicalCertificateValidUntil = serializers.DateField(
        source="medical_certificate_valid_until", allow_null=True, required=False
    )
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
            "pkkDownloadedAt",
            "pkkReturnedAt",
            "medicalCertificateCompleted",
            "medicalCertificateValidUntil",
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
    # Ticks, not timestamps. The client must not decide when something happened -
    # a clock that is off, or a form reopened tomorrow, would backdate the record
    # the starostwo cares about. Same shape as document verification above.
    pkkDownloaded = serializers.BooleanField(required=False)
    pkkReturned = serializers.BooleanField(required=False)
    medicalCertificateCompleted = serializers.BooleanField(required=False)
    medicalCertificateValidUntil = serializers.DateField(required=False, allow_null=True)
    guardianConsentCompleted = serializers.BooleanField(required=False)
    psychologicalCertificateCompleted = serializers.BooleanField(required=False)
    theoryCompleted = serializers.BooleanField(required=False)
    theoryPassedInWord = serializers.BooleanField(required=False)
    firstAidCompleted = serializers.BooleanField(required=False)
    internalExamRequired = serializers.BooleanField(required=False)
    internalTheoryExamPassed = serializers.BooleanField(required=False)
    internalPracticalExamPassed = serializers.BooleanField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    def save(self, *, enrollment, updated_by):
        return update_manual_readiness(
            enrollment,
            self.validated_data,
            updated_by=updated_by,
        )
