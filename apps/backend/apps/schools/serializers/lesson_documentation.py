from decimal import Decimal

from rest_framework import serializers

from apps.common.date_fields import BoundedDateField, BoundedDateTimeField

from ..models import (
    LessonOfficialEntry,
    LessonSignatureMethod,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
)
from ..presenters.users import get_user_display_name
from ..services.lesson_documentation.entry_state import (
    _is_official_entry_frozen,
    can_record_student_signature,
)
from .lesson_fields import LessonDisplayFieldsMixin


class LessonDocumentationLessonSerializer(LessonDisplayFieldsMixin, serializers.Serializer):
    uuid = serializers.UUIDField()
    status = serializers.SerializerMethodField()
    date = serializers.SerializerMethodField()
    startTime = serializers.SerializerMethodField()
    endTime = serializers.SerializerMethodField()
    studentName = serializers.SerializerMethodField()
    instructorName = serializers.SerializerMethodField()
    vehicleName = serializers.SerializerMethodField()
    category = serializers.CharField(source="category.code")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")


class _OfficialEntryFieldsSerializer(serializers.ModelSerializer):
    lessonDate = serializers.DateField(source="lesson_date")
    startedAt = serializers.DateTimeField(source="started_at")
    endedAt = serializers.DateTimeField(source="ended_at")
    durationMinutes = serializers.IntegerField(source="duration_minutes")
    practiceUnits = serializers.DecimalField(
        source="practice_units",
        max_digits=5,
        decimal_places=2,
    )
    officialTopic = serializers.CharField(source="official_topic", allow_blank=True)
    categorySnapshot = serializers.CharField(source="category_snapshot")
    vehicleRegistrationSnapshot = serializers.CharField(
        source="vehicle_registration_snapshot",
        allow_blank=True,
    )
    instructorNameSnapshot = serializers.CharField(
        source="instructor_name_snapshot",
        allow_blank=True,
    )
    instructorSignedAt = serializers.DateTimeField(source="instructor_signed_at", allow_null=True)
    studentSignedAt = serializers.DateTimeField(source="student_signed_at", allow_null=True)
    studentSignatureMethod = serializers.CharField(
        source="student_signature_method",
        allow_blank=True,
    )

    class Meta:
        model = LessonOfficialEntry


class LessonOfficialEntrySerializer(_OfficialEntryFieldsSerializer):
    status = serializers.SerializerMethodField()
    statusLabel = serializers.CharField(source="get_status_display")
    isFrozen = serializers.SerializerMethodField()
    # Whether the entry is at the learner's turn; who may record it is in permissions.
    canConfirmStudentSignature = serializers.SerializerMethodField()
    startLocation = serializers.CharField(source="lesson.start_location", allow_blank=True)
    scheduledBackdated = serializers.SerializerMethodField()
    scheduledBackdatedAt = serializers.DateTimeField(
        source="lesson.scheduled_backdated_at", allow_null=True
    )
    studentNameSnapshot = serializers.CharField(source="student_name_snapshot", allow_blank=True)
    instructorRecordNumberSnapshot = serializers.CharField(
        source="instructor_record_number_snapshot",
        allow_blank=True,
    )
    instructorSignatureMethod = serializers.CharField(
        source="instructor_signature_method",
        allow_blank=True,
    )
    lockedAt = serializers.DateTimeField(source="locked_at", allow_null=True)
    lockedByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta(_OfficialEntryFieldsSerializer.Meta):
        fields = (
            "uuid",
            "status",
            "statusLabel",
            "isFrozen",
            "canConfirmStudentSignature",
            "lessonDate",
            "startedAt",
            "endedAt",
            "durationMinutes",
            "practiceUnits",
            "kilometers",
            "officialTopic",
            "startLocation",
            "scheduledBackdated",
            "scheduledBackdatedAt",
            "studentNameSnapshot",
            "categorySnapshot",
            "vehicleRegistrationSnapshot",
            "instructorNameSnapshot",
            "instructorRecordNumberSnapshot",
            "instructorSignedAt",
            "instructorSignatureMethod",
            "studentSignedAt",
            "studentSignatureMethod",
            "lockedAt",
            "lockedByName",
            "createdAt",
            "updatedAt",
        )

    def get_status(self, entry) -> str:
        return entry.status.lower()

    def get_isFrozen(self, entry) -> bool:
        return _is_official_entry_frozen(entry)

    def get_canConfirmStudentSignature(self, entry) -> bool:
        return can_record_student_signature(entry)

    def get_scheduledBackdated(self, entry) -> bool:
        return entry.lesson.scheduled_backdated_at is not None

    def get_lockedByName(self, entry) -> str:
        if entry.locked_by_id:
            return get_user_display_name(entry.locked_by)
        return ""


class LessonTeachingNoteSerializer(serializers.ModelSerializer):
    visibility = serializers.SerializerMethodField()
    visibilityLabel = serializers.CharField(source="get_visibility_display")
    programTopic = serializers.CharField(source="program_topic", allow_blank=True)
    routeSummary = serializers.CharField(source="route_summary", allow_blank=True)
    tasksPerformed = serializers.CharField(source="tasks_performed", allow_blank=True)
    instructorInterventions = serializers.CharField(
        source="instructor_interventions",
        allow_blank=True,
    )
    progressRating = serializers.IntegerField(source="progress_rating", allow_null=True)
    nextLessonPlan = serializers.CharField(source="next_lesson_plan", allow_blank=True)
    privateNote = serializers.CharField(source="private_note", allow_blank=True)
    legacyCompletionNote = serializers.CharField(source="legacy_completion_note", allow_blank=True)
    createdByName = serializers.SerializerMethodField()
    updatedByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = LessonTeachingNote
        fields = (
            "uuid",
            "visibility",
            "visibilityLabel",
            "programTopic",
            "routeSummary",
            "tasksPerformed",
            "mistakes",
            "instructorInterventions",
            "progressRating",
            "nextLessonPlan",
            "privateNote",
            "legacyCompletionNote",
            "createdByName",
            "updatedByName",
            "createdAt",
            "updatedAt",
        )

    def get_visibility(self, note) -> str:
        return note.visibility.lower()

    def get_createdByName(self, note) -> str:
        if note.created_by_id:
            return get_user_display_name(note.created_by)
        return ""

    def get_updatedByName(self, note) -> str:
        if note.updated_by_id:
            return get_user_display_name(note.updated_by)
        return ""


class LessonDocumentationPermissionsSerializer(serializers.Serializer):
    canViewTeachingNote = serializers.BooleanField()
    canEditOfficialEntry = serializers.BooleanField()
    canEditTeachingNote = serializers.BooleanField()
    canSignOfficialEntry = serializers.BooleanField()
    canConfirmStudentSignature = serializers.BooleanField()
    canLockOfficialEntry = serializers.BooleanField()
    canExportOfficialEntry = serializers.BooleanField()
    canCorrectOfficialEntry = serializers.BooleanField(required=False)
    canViewAuditLog = serializers.BooleanField()


class LessonDocumentationResponseSerializer(serializers.Serializer):
    lesson = LessonDocumentationLessonSerializer()
    officialEntry = LessonOfficialEntrySerializer(allow_null=True)
    teachingNote = LessonTeachingNoteSerializer(allow_null=True)
    permissions = LessonDocumentationPermissionsSerializer()


class LessonOfficialEntrySignatureSerializer(serializers.Serializer):
    signatureMethod = serializers.CharField(required=False, allow_blank=True)

    def validate_signatureMethod(self, value):
        if not value:
            return LessonSignatureMethod.SESSION_CONFIRMATION
        normalized = value.upper()
        if normalized not in LessonSignatureMethod.values:
            raise serializers.ValidationError(
                "Nieobsługiwana metoda podpisu.", code="unsupported_signature_method"
            )
        return normalized

    def validate(self, attrs):
        if "signatureMethod" not in attrs:
            attrs["signatureMethod"] = LessonSignatureMethod.SESSION_CONFIRMATION
        return attrs


class MyCourseLessonCardSerializer(_OfficialEntryFieldsSerializer):
    """The learner's own view of a card they are asked to sign.

    Narrower than the office's serializer: the learner signs what the regulation puts on the card and nothing the panel keeps for itself.
    """

    lessonUuid = serializers.UUIDField(source="lesson.uuid")
    uuid = serializers.UUIDField()

    class Meta(_OfficialEntryFieldsSerializer.Meta):
        fields = (
            "lessonUuid",
            "uuid",
            "lessonDate",
            "startedAt",
            "endedAt",
            "durationMinutes",
            "practiceUnits",
            "officialTopic",
            "categorySnapshot",
            "vehicleRegistrationSnapshot",
            "instructorNameSnapshot",
            "instructorSignedAt",
            "studentSignedAt",
            "studentSignatureMethod",
        )


class LessonOfficialEntryUpdateSerializer(serializers.Serializer):
    # The form's read of this entry; a save from an older read is refused, not merged.
    expectedUpdatedAt = BoundedDateTimeField(required=False)
    lessonDate = BoundedDateField(required=False)
    startedAt = BoundedDateTimeField(required=False)
    endedAt = BoundedDateTimeField(required=False)
    durationMinutes = serializers.IntegerField(required=False, min_value=1, max_value=600)
    practiceUnits = serializers.DecimalField(
        required=False,
        max_digits=5,
        decimal_places=2,
        min_value=Decimal("0.25"),
        max_value=Decimal("10.00"),
    )
    kilometers = serializers.DecimalField(
        required=False,
        allow_null=True,
        max_digits=7,
        decimal_places=1,
        min_value=Decimal("0.0"),
        max_value=Decimal("1000.0"),
    )
    officialTopic = serializers.CharField(required=False, allow_blank=True, max_length=255)
    vehicleRegistrationSnapshot = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=32,
    )
    instructorRecordNumberSnapshot = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=64,
    )

    def validate(self, attrs):
        instance = self.context.get("official_entry")
        started_at = attrs.get("startedAt") or getattr(instance, "started_at", None)
        ended_at = attrs.get("endedAt") or getattr(instance, "ended_at", None)
        if started_at and ended_at and ended_at <= started_at:
            raise serializers.ValidationError(
                {"endedAt": "Godzina zakończenia musi być późniejsza od rozpoczęcia."},
                code="end_before_start",
            )
        return attrs


class LessonTeachingNoteUpdateSerializer(serializers.Serializer):
    # The form's read of this note; a save from an older read is refused, not merged.
    expectedUpdatedAt = BoundedDateTimeField(required=False)
    visibility = serializers.CharField(required=False)
    programTopic = serializers.CharField(required=False, allow_blank=True, max_length=255)
    routeSummary = serializers.CharField(required=False, allow_blank=True, max_length=500)
    tasksPerformed = serializers.CharField(required=False, allow_blank=True)
    mistakes = serializers.CharField(required=False, allow_blank=True)
    instructorInterventions = serializers.CharField(required=False, allow_blank=True)
    progressRating = serializers.IntegerField(
        required=False,
        allow_null=True,
        min_value=1,
        max_value=5,
    )
    nextLessonPlan = serializers.CharField(required=False, allow_blank=True)
    privateNote = serializers.CharField(required=False, allow_blank=True)

    def validate_visibility(self, value):
        normalized = value.upper()
        allowed = {choice.value for choice in LessonTeachingNoteVisibility}
        if normalized not in allowed:
            raise serializers.ValidationError(
                "Nieprawidłowa widoczność notatki.", code="invalid_note_visibility"
            )
        return normalized


class LessonDocumentationUpdateSerializer(serializers.Serializer):
    officialEntry = LessonOfficialEntryUpdateSerializer(required=False)
    teachingNote = LessonTeachingNoteUpdateSerializer(required=False)

    def validate(self, attrs):
        if "officialEntry" not in attrs and "teachingNote" not in attrs:
            raise serializers.ValidationError(
                "Przekaż officialEntry albo teachingNote do aktualizacji.",
                code="update_payload_required",
            )
        return attrs
