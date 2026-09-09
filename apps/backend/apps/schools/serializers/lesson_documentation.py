from decimal import Decimal

from rest_framework import serializers

from ..models import (
    DrivingLessonStatus,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonOfficialEntry,
    LessonSignatureMethod,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
)
from ..presenters.users import get_user_display_name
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


class LessonOfficialEntrySerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    statusLabel = serializers.CharField(source="get_status_display")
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
    startLocation = serializers.CharField(source="lesson.start_location", allow_blank=True)
    scheduledBackdated = serializers.SerializerMethodField()
    scheduledBackdatedAt = serializers.DateTimeField(
        source="lesson.scheduled_backdated_at", allow_null=True
    )
    studentNameSnapshot = serializers.CharField(source="student_name_snapshot", allow_blank=True)
    categorySnapshot = serializers.CharField(source="category_snapshot")
    vehicleRegistrationSnapshot = serializers.CharField(
        source="vehicle_registration_snapshot",
        allow_blank=True,
    )
    instructorNameSnapshot = serializers.CharField(
        source="instructor_name_snapshot",
        allow_blank=True,
    )
    instructorRecordNumberSnapshot = serializers.CharField(
        source="instructor_record_number_snapshot",
        allow_blank=True,
    )
    instructorSignedAt = serializers.DateTimeField(source="instructor_signed_at", allow_null=True)
    instructorSignatureMethod = serializers.CharField(
        source="instructor_signature_method",
        allow_blank=True,
    )
    studentSignedAt = serializers.DateTimeField(source="student_signed_at", allow_null=True)
    studentSignatureMethod = serializers.CharField(
        source="student_signature_method",
        allow_blank=True,
    )
    lockedAt = serializers.DateTimeField(source="locked_at", allow_null=True)
    lockedByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = LessonOfficialEntry
        fields = (
            "uuid",
            "status",
            "statusLabel",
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

    def get_status(self, entry):
        return entry.status.lower()

    def get_scheduledBackdated(self, entry):
        return entry.lesson.scheduled_backdated_at is not None

    def get_lockedByName(self, entry):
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

    def get_visibility(self, note):
        return note.visibility.lower()

    def get_createdByName(self, note):
        if note.created_by_id:
            return get_user_display_name(note.created_by)
        return ""

    def get_updatedByName(self, note):
        if note.updated_by_id:
            return get_user_display_name(note.updated_by)
        return ""


class LessonDocumentationPermissionsSerializer(serializers.Serializer):
    canViewTeachingNote = serializers.BooleanField()
    canEditOfficialEntry = serializers.BooleanField()
    canEditTeachingNote = serializers.BooleanField()
    canSignOfficialEntry = serializers.BooleanField()
    canLockOfficialEntry = serializers.BooleanField()
    canExportOfficialEntry = serializers.BooleanField()
    canCorrectOfficialEntry = serializers.BooleanField(required=False)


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
            raise serializers.ValidationError("Nieobsługiwana metoda podpisu.")
        return normalized

    def validate(self, attrs):
        if "signatureMethod" not in attrs:
            attrs["signatureMethod"] = LessonSignatureMethod.SESSION_CONFIRMATION
        return attrs


class MyCourseLessonCardSerializer(serializers.Serializer):
    """The learner's own view of a card they are asked to sign.

    Narrower than LessonOfficialEntrySerializer on purpose: the learner signs
    what the regulation puts on the card, and nothing the panel keeps for the
    office. lessonUuid is what the signing call addresses.
    """

    lessonUuid = serializers.UUIDField(source="lesson.uuid")
    uuid = serializers.UUIDField()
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


class LessonOfficialEntryUpdateSerializer(serializers.Serializer):
    lessonDate = serializers.DateField(required=False)
    startedAt = serializers.DateTimeField(required=False)
    endedAt = serializers.DateTimeField(required=False)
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
                {"endedAt": "Godzina zakończenia musi być późniejsza od rozpoczęcia."}
            )
        return attrs


class LessonTeachingNoteUpdateSerializer(serializers.Serializer):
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
            raise serializers.ValidationError("Nieprawidłowa widoczność notatki.")
        return normalized


class LessonEntryAmendmentSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    statusLabel = serializers.CharField(source="get_status_display")
    fieldName = serializers.CharField(source="field_name")
    fieldLabel = serializers.CharField(source="field_label")
    oldValueHash = serializers.CharField(source="old_value_hash")
    newValue = serializers.CharField(source="new_value")
    requestedByName = serializers.SerializerMethodField()
    resolvedByName = serializers.SerializerMethodField()
    resolutionNote = serializers.CharField(source="resolution_note", allow_blank=True)
    resolvedAt = serializers.DateTimeField(source="resolved_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = LessonEntryAmendment
        fields = (
            "uuid",
            "status",
            "statusLabel",
            "fieldName",
            "fieldLabel",
            "oldValueHash",
            "newValue",
            "reason",
            "resolutionNote",
            "requestedByName",
            "resolvedByName",
            "resolvedAt",
            "createdAt",
            "updatedAt",
        )

    def get_status(self, amendment):
        return amendment.status.lower()

    def get_requestedByName(self, amendment):
        if amendment.requested_by_id:
            return get_user_display_name(amendment.requested_by)
        return ""

    def get_resolvedByName(self, amendment):
        if amendment.resolved_by_id:
            return get_user_display_name(amendment.resolved_by)
        return ""


class LessonStatusAmendmentOptionSerializer(serializers.Serializer):
    status = serializers.CharField()
    label = serializers.CharField()


class LessonEntryAmendmentListSerializer(serializers.Serializer):
    items = LessonEntryAmendmentSerializer(many=True)
    totalCount = serializers.IntegerField()
    # Which fields may be corrected at all, as {fieldName: label}. Sent with the
    # list so a client offering the correction form does not keep a second copy
    # of LESSON_ENTRY_AMENDMENT_FIELDS - the copy is what drifts, and a field
    # offered here but rejected on POST is a form that fails after it is filled.
    fields = serializers.DictField(child=serializers.CharField())
    # Valid targets for the `status` correction from this lesson's current
    # status. A list of {status, label}, not a dict keyed by
    # status: `createRawSchema` camelCases keys recursively on the client, so
    # a dict here would arrive as {cancelled: ..., noShow: ...} and no longer
    # match `DrivingLessonStatus`'s own values (already learned the hard way
    # once, see the memory on enum-keyed dicts through this pipeline). Empty
    # when there is no target, in which case `fields` already omits `status`
    # too - a select with no options would be worse than not offering it.
    statusOptions = LessonStatusAmendmentOptionSerializer(many=True)


class LessonEntryAmendmentCreateSerializer(serializers.Serializer):
    fieldName = serializers.CharField(max_length=64)
    newValue = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)
    reason = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)

    def validate_fieldName(self, value):
        allowed_fields = self.context.get("allowed_fields") or {}
        if value not in allowed_fields:
            raise serializers.ValidationError("Nieobsługiwane pole korekty.")
        return value

    def _get_value_validator(self, field_name):
        validators = {
            "lessonDate": serializers.DateField(),
            "startedAt": serializers.DateTimeField(),
            "endedAt": serializers.DateTimeField(),
            "durationMinutes": serializers.IntegerField(min_value=1, max_value=600),
            "practiceUnits": serializers.DecimalField(
                max_digits=5,
                decimal_places=2,
                min_value=Decimal("0.25"),
                max_value=Decimal("10.00"),
            ),
            "kilometers": serializers.DecimalField(
                max_digits=7,
                decimal_places=1,
                min_value=Decimal("0.0"),
                max_value=Decimal("1000.0"),
            ),
            "officialTopic": serializers.CharField(allow_blank=True, max_length=255),
            "vehicleRegistrationSnapshot": serializers.CharField(max_length=32),
            "instructorRecordNumberSnapshot": serializers.CharField(max_length=64),
            # Broader than any one lesson's actual targets on purpose
            # which of these three is actually offered from the
            # lesson's current status is a service-layer, per-request
            # question (`get_lesson_status_amendment_options`), not a static
            # shape this serializer can answer.
            "status": serializers.ChoiceField(
                choices=[
                    DrivingLessonStatus.COMPLETED,
                    DrivingLessonStatus.CANCELLED,
                    DrivingLessonStatus.NO_SHOW,
                ]
            ),
        }
        return validators[field_name]

    def validate(self, attrs):
        new_value = attrs.get("newValue", "").strip()
        reason = attrs.get("reason", "").strip()
        if not new_value:
            raise serializers.ValidationError({"newValue": "Nowa wartość jest wymagana."})
        if not reason:
            raise serializers.ValidationError({"reason": "Powód korekty jest wymagany."})
        validator = self._get_value_validator(attrs["fieldName"])
        try:
            validator.run_validation(new_value)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError({"newValue": exc.detail}) from exc
        attrs["newValue"] = new_value
        attrs["reason"] = reason
        return attrs


class LessonEntryAmendmentResolutionSerializer(serializers.Serializer):
    resolutionNote = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        max_length=2000,
    )


class LessonDocumentationAuditLogSerializer(serializers.ModelSerializer):
    action = serializers.SerializerMethodField()
    actionLabel = serializers.CharField(source="get_action_display")
    actorName = serializers.SerializerMethodField()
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

    def get_action(self, audit_log):
        return audit_log.action.lower()

    def get_actorName(self, audit_log):
        if audit_log.actor_id:
            return get_user_display_name(audit_log.actor)
        return ""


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
            raise serializers.ValidationError("Nieobsługiwany format eksportu.")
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
    message = serializers.CharField()


class EnrollmentDocumentationCompletenessSerializer(serializers.Serializer):
    status = serializers.CharField()
    issues = EnrollmentDocumentationCompletenessIssueSerializer(many=True)


class EnrollmentDocumentationCardResponseSerializer(serializers.Serializer):
    """Read model: the aggregated card for one CourseEnrollment.

    ``completeness`` is the authoritative export-readiness
    result from ``evaluate_enrollment_documentation_completeness``, replacing
    the earlier naive ``isComplete``/``issues`` projection.
    """

    school = LessonDocumentationExportSchoolSerializer()
    course = EnrollmentDocumentationCardCourseSerializer()
    items = LessonOfficialEntrySerializer(many=True)
    totals = EnrollmentDocumentationCardTotalsSerializer()
    completeness = EnrollmentDocumentationCompletenessSerializer()


class LessonDocumentationUpdateSerializer(serializers.Serializer):
    officialEntry = LessonOfficialEntryUpdateSerializer(required=False)
    teachingNote = LessonTeachingNoteUpdateSerializer(required=False)

    def validate(self, attrs):
        if "officialEntry" not in attrs and "teachingNote" not in attrs:
            raise serializers.ValidationError(
                "Przekaż officialEntry albo teachingNote do aktualizacji."
            )
        return attrs
