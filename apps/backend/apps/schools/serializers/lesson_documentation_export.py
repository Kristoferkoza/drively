from rest_framework import serializers

from ..models import (
    LessonDocumentationAuditLog,
)
from ..presenters.users import get_user_display_name
from ..services.lesson_documentation.amendments import LESSON_ENTRY_AMENDMENT_FIELDS
from .lesson_documentation import LessonDocumentationLessonSerializer, LessonOfficialEntrySerializer
from .lesson_documentation_amendments import LessonEntryAmendmentSerializer

# A correction names the same label in its `fieldLabel`; teaching note fields have no correction.
DOCUMENTATION_FIELD_LABELS = {
    **{name: label for name, (_model_field, label) in LESSON_ENTRY_AMENDMENT_FIELDS.items()},
    "visibility": "Widoczność notatki",
    "programTopic": "Temat programu w notatce instruktora",
    "routeSummary": "Trasa / obszar jazdy",
    "tasksPerformed": "Wykonane zadania",
    "mistakes": "Błędy do poprawy",
    "instructorInterventions": "Interwencje instruktora",
    "progressRating": "Ocena postępu",
    "nextLessonPlan": "Plan kolejnej lekcji",
    "privateNote": "Notatka prywatna",
}


class LessonDocumentationAuditLogSerializer(serializers.ModelSerializer):
    action = serializers.SerializerMethodField()
    actionLabel = serializers.SerializerMethodField()
    actorName = serializers.SerializerMethodField()
    metadata = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    ipAddress = serializers.IPAddressField(source="ip_address", allow_null=True)
    userAgent = serializers.CharField(source="user_agent", allow_blank=True)

    class Meta:
        model = LessonDocumentationAuditLog
        fields = (
            "uuid",
            "action",
            "actionLabel",
            "actorName",
            "metadata",
            "ipAddress",
            "userAgent",
            "createdAt",
        )

    def get_action(self, audit_log) -> str:
        return audit_log.action.lower()

    def get_actionLabel(self, audit_log) -> str:
        label = audit_log.get_action_display()
        # Set on the history's collapsed reads; "razy" is right for every count above one.
        view_count = getattr(audit_log, "view_count", 1)
        return f"{label} {view_count} razy" if view_count > 1 else label

    def get_actorName(self, audit_log) -> str:
        if audit_log.actor_id:
            return get_user_display_name(audit_log.actor)
        return ""

    def get_metadata(self, audit_log) -> dict:
        metadata = dict(audit_log.metadata or {})
        # The log stores API field names; the history shows labels and leaves out a name without one.
        labels = [
            DOCUMENTATION_FIELD_LABELS[name]
            for name in metadata.get("fields", [])
            if name in DOCUMENTATION_FIELD_LABELS
        ]
        if labels:
            metadata["fields"] = labels
        else:
            metadata.pop("fields", None)
        if field_label := DOCUMENTATION_FIELD_LABELS.get(metadata.get("fieldName", "")):
            metadata["fieldName"] = field_label
        else:
            metadata.pop("fieldName", None)
        # `source` only repeats the action (a correction) or marks seeded data.
        metadata.pop("source", None)
        # The correction list shows no UUID to match this one against.
        metadata.pop("amendmentUuid", None)
        return metadata


class LessonDocumentationAuditLogListSerializer(serializers.Serializer):
    items = LessonDocumentationAuditLogSerializer(many=True)
    totalCount = serializers.IntegerField()


class LessonDocumentationExportSchoolSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    city = serializers.CharField(allow_blank=True)
    street = serializers.CharField(allow_blank=True)
    postalCode = serializers.CharField(allow_blank=True)
    registryNumber = serializers.CharField(allow_blank=True)
    registryAuthority = serializers.CharField(allow_blank=True)


class LessonDocumentationExportCourseSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(allow_null=True)
    courseLabel = serializers.CharField(allow_blank=True)
    category = serializers.CharField(allow_blank=True)
    startedAt = serializers.DateField(allow_null=True)
    practiceDone = serializers.DecimalField(max_digits=5, decimal_places=2, allow_null=True)
    practiceRequired = serializers.DecimalField(max_digits=5, decimal_places=2, allow_null=True)


class LessonDocumentationExportSignaturesSerializer(serializers.Serializer):
    instructorSignedAt = serializers.DateTimeField(allow_null=True)
    instructorSignatureMethod = serializers.CharField(allow_blank=True)
    studentSignedAt = serializers.DateTimeField(allow_null=True)
    studentSignatureMethod = serializers.CharField(allow_blank=True)
    lockedAt = serializers.DateTimeField(allow_null=True)
    lockedByName = serializers.CharField(allow_blank=True)


class LessonDocumentationExportPayloadSerializer(serializers.Serializer):
    generatedAt = serializers.DateTimeField()
    exportedByName = serializers.CharField(allow_blank=True)
    exportFormat = serializers.CharField()
    school = LessonDocumentationExportSchoolSerializer()
    course = LessonDocumentationExportCourseSerializer()
    lesson = LessonDocumentationLessonSerializer()
    officialEntry = LessonOfficialEntrySerializer()
    signatures = LessonDocumentationExportSignaturesSerializer()
    amendments = LessonEntryAmendmentSerializer(many=True)
    auditMetadata = serializers.DictField()


class LessonDocumentationExportQuerySerializer(serializers.Serializer):
    format = serializers.CharField(required=False, allow_blank=True)

    def validate_format(self, value):
        if not value:
            return "print_payload"
        normalized = value.strip().lower()
        if normalized not in {"print_payload", "json"}:
            raise serializers.ValidationError(
                "Nieobsługiwany format eksportu.", code="unsupported_export_format"
            )
        return "print_payload" if normalized == "json" else normalized

    def validate(self, attrs):
        if "format" not in attrs:
            attrs["format"] = "print_payload"
        return attrs


class EnrollmentDocumentationCardCourseSerializer(LessonDocumentationExportCourseSerializer):
    """Course header for the aggregated card - export header plus the student name."""

    studentName = serializers.CharField(allow_blank=True)


class EnrollmentDocumentationCardTotalsSerializer(serializers.Serializer):
    entryCount = serializers.IntegerField()
    totalDurationMinutes = serializers.IntegerField()
    totalPracticeUnits = serializers.DecimalField(max_digits=8, decimal_places=2)
    totalKilometers = serializers.DecimalField(
        max_digits=9,
        decimal_places=1,
        allow_null=True,
    )
    practiceHoursReconciled = serializers.BooleanField()


class EnrollmentDocumentationCompletenessIssueSerializer(serializers.Serializer):
    code = serializers.CharField()
    severity = serializers.CharField()
    recordType = serializers.CharField(source="record_type")
    recordId = serializers.CharField(source="record_id")
    subject = serializers.CharField()
    detail = serializers.CharField()
    message = serializers.CharField()


class EnrollmentDocumentationCompletenessSerializer(serializers.Serializer):
    status = serializers.CharField()
    issues = EnrollmentDocumentationCompletenessIssueSerializer(many=True)


class EnrollmentDocumentationCardResponseSerializer(serializers.Serializer):
    """Read model: the aggregated card for one CourseEnrollment.

    ``completeness`` is the export-readiness validator's own result rather than a second projection of it.
    """

    school = LessonDocumentationExportSchoolSerializer()
    course = EnrollmentDocumentationCardCourseSerializer()
    items = LessonOfficialEntrySerializer(many=True)
    totals = EnrollmentDocumentationCardTotalsSerializer()
    completeness = EnrollmentDocumentationCompletenessSerializer()
