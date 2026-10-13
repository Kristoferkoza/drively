from datetime import timedelta

from rest_framework import serializers

from apps.common.date_fields import BoundedDateField

from ..services.bookable_slot_diagnostics import SLOT_GENERATION_BLOCK_SOURCE_CHOICES
from ..slot_rules import SLOT_DURATION_CHOICES, SLOT_GENERATION_MAX_RANGE_DAYS


def validate_slot_duration_choice(value, message):
    if value not in SLOT_DURATION_CHOICES:
        raise serializers.ValidationError(message, code="invalid_time")
    return value


class SchoolCalendarRangeQuerySerializer(serializers.Serializer):
    dateFrom = BoundedDateField()
    dateTo = BoundedDateField()
    instructorUuid = serializers.UUIDField(required=False)

    def validate(self, attrs):
        date_from = attrs["dateFrom"]
        date_to = attrs["dateTo"]
        if date_to < date_from:
            raise serializers.ValidationError(
                "Data końcowa nie może być wcześniejsza niż data początkowa.",
                code="date_to_before_date_from",
            )
        if date_to - date_from > timedelta(days=SLOT_GENERATION_MAX_RANGE_DAYS):
            raise serializers.ValidationError(
                f"Wybierz zakres nie dłuższy niż {SLOT_GENERATION_MAX_RANGE_DAYS} dni.",
                code="date_range_too_long",
            )
        return attrs


class SchoolCalendarInstructorSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())
    isCurrentUser = serializers.BooleanField()
    # Whether the reader may generate, add, hide or move this instructor's slots.
    canManageSlots = serializers.BooleanField()
    preferredLessonDurationMinutes = serializers.IntegerField()


class CalendarEventSerializer(serializers.Serializer):
    type = serializers.CharField()
    uuid = serializers.CharField(allow_blank=True)
    date = serializers.DateField()
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    durationMinutes = serializers.IntegerField()
    title = serializers.CharField()
    subtitle = serializers.CharField(allow_blank=True)
    status = serializers.CharField(allow_blank=True)
    statusLabel = serializers.CharField(allow_blank=True)
    tone = serializers.CharField()
    note = serializers.CharField(allow_blank=True)
    isBlocking = serializers.BooleanField()
    source = serializers.CharField(allow_blank=True)  # type: ignore[assignment]
    instructorUuid = serializers.UUIDField(allow_null=True)
    instructorName = serializers.CharField()


class SchoolCalendarEventSerializer(CalendarEventSerializer):
    studentName = serializers.CharField(required=False)
    vehicleName = serializers.CharField(required=False)
    category = serializers.CharField(required=False)
    courseEnrollmentUuid = serializers.UUIDField(required=False, allow_null=True)
    drivingHourBalanceUuid = serializers.UUIDField(required=False, allow_null=True)
    canComplete = serializers.BooleanField(required=False)


class SchoolCalendarLegendItemSerializer(serializers.Serializer):
    type = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class SchoolCalendarRangeResponseSerializer(serializers.Serializer):
    schoolUuid = serializers.UUIDField()
    schoolName = serializers.CharField()
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    timezone = serializers.CharField()
    instructors = SchoolCalendarInstructorSerializer(many=True)
    events = SchoolCalendarEventSerializer(many=True)
    legend = SchoolCalendarLegendItemSerializer(many=True)


class SchoolCalendarBookableSlotCreateSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField(required=False)
    date = serializers.DateField()
    startTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    endTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    durationMinutes = serializers.IntegerField(min_value=1)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)


class SchoolCalendarBookableSlotRescheduleSerializer(serializers.Serializer):
    startTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    endTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])


class SchoolCalendarBookableSlotGenerationPreviewRequestSerializer(
    serializers.Serializer,
):
    instructorUuid = serializers.UUIDField(required=False)
    dateFrom = BoundedDateField()
    dateTo = BoundedDateField()
    preferredDurationMinutes = serializers.IntegerField(required=False)
    replaceExistingFreeSlots = serializers.BooleanField(required=False, default=False)

    def validate_preferredDurationMinutes(self, value):
        return validate_slot_duration_choice(
            value,
            "Wybierz preferowaną długość slotu: 60, 90 albo 120 minut.",
        )

    def validate(self, attrs):
        date_from = attrs["dateFrom"]
        date_to = attrs["dateTo"]
        if date_to < date_from:
            raise serializers.ValidationError(
                "Data końcowa nie może być wcześniejsza niż data początkowa.",
                code="date_to_before_date_from",
            )
        if (date_to - date_from).days + 1 > SLOT_GENERATION_MAX_RANGE_DAYS:
            raise serializers.ValidationError(
                "Wybierz zakres generowania nie dłuższy niż 31 dni.", code="date_range_too_long"
            )
        return attrs


class SchoolCalendarGeneratedBookableSlotSerializer(serializers.Serializer):
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    durationMinutes = serializers.IntegerField()


class SchoolCalendarBookableSlotGenerationRangeSerializer(serializers.Serializer):
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    durationMinutes = serializers.IntegerField()


class SchoolCalendarBookableSlotGenerationBlockedRangeSerializer(
    SchoolCalendarBookableSlotGenerationRangeSerializer,
):
    source = serializers.ChoiceField(choices=SLOT_GENERATION_BLOCK_SOURCE_CHOICES)  # type: ignore[assignment]
    sourceLabel = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    description = serializers.CharField()


class SchoolCalendarBookableSlotGenerationReplacementRangeSerializer(
    SchoolCalendarBookableSlotGenerationRangeSerializer,
):
    uuid = serializers.UUIDField()
    label = serializers.CharField()  # type: ignore[assignment]
    description = serializers.CharField()


class SchoolCalendarBookableSlotGenerationWarningSerializer(serializers.Serializer):
    code = serializers.ChoiceField(
        choices=[
            "no_availability",
            "fully_blocked",
            "past_day",
            "too_short_remaining_range",
        ],
    )
    message = serializers.CharField()


class SchoolCalendarBookableSlotGenerationDiagnosticsSerializer(
    serializers.Serializer,
):
    message = serializers.CharField()
    warnings = SchoolCalendarBookableSlotGenerationWarningSerializer(many=True)
    availabilityRanges = SchoolCalendarBookableSlotGenerationRangeSerializer(many=True)
    remainingRanges = SchoolCalendarBookableSlotGenerationRangeSerializer(many=True)
    replacementRanges = SchoolCalendarBookableSlotGenerationReplacementRangeSerializer(
        many=True,
    )
    blockedRanges = SchoolCalendarBookableSlotGenerationBlockedRangeSerializer(
        many=True,
    )


class SchoolCalendarGeneratedBookableSlotDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    weekday = serializers.IntegerField()
    slots = SchoolCalendarGeneratedBookableSlotSerializer(many=True)
    diagnostics = SchoolCalendarBookableSlotGenerationDiagnosticsSerializer()


class SchoolCalendarBookableSlotGenerationPreviewResponseSerializer(
    serializers.Serializer,
):
    instructorUuid = serializers.UUIDField()
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    preferredDurationMinutes = serializers.IntegerField()
    replaceExistingFreeSlots = serializers.BooleanField()
    existingSlotUuidsToDelete = serializers.ListField(child=serializers.UUIDField())
    days = SchoolCalendarGeneratedBookableSlotDaySerializer(many=True)


class SchoolCalendarBookableSlotSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    instructorUuid = serializers.UUIDField(source="instructor.user.uuid")
    instructorName = serializers.CharField(source="instructor.user.get_full_name")
    date = serializers.DateField()
    startTime = serializers.TimeField(source="starts_at", format="%H:%M")
    endTime = serializers.TimeField(source="ends_at", format="%H:%M")
    isActive = serializers.BooleanField(source="is_active")
    note = serializers.CharField(allow_blank=True)


class SchoolCalendarGeneratedBookableSlotCommitItemSerializer(serializers.Serializer):
    date = serializers.DateField()
    startTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    endTime = serializers.TimeField(format="%H:%M", input_formats=["%H:%M"])
    durationMinutes = serializers.IntegerField()

    def validate_durationMinutes(self, value):
        return validate_slot_duration_choice(
            value,
            "Wybierz długość slotu: 60, 90 albo 120 minut.",
        )


class SchoolCalendarBookableSlotGenerationCommitRequestSerializer(
    serializers.Serializer,
):
    instructorUuid = serializers.UUIDField(required=False)
    existingSlotUuidsToDelete = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        default=list,
    )
    slots = SchoolCalendarGeneratedBookableSlotCommitItemSerializer(many=True)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def validate_slots(self, value):
        if not value:
            raise serializers.ValidationError(
                "Wybierz co najmniej jeden slot do zapisania.", code="slots_required"
            )
        if len(value) > 120:
            raise serializers.ValidationError(
                "Jednorazowo możesz zapisać maksymalnie 120 slotów.", code="too_many_slots"
            )
        return value


class SchoolCalendarBookableSlotGenerationCommitResponseSerializer(
    serializers.Serializer,
):
    instructorUuid = serializers.UUIDField()
    createdCount = serializers.IntegerField()
    deletedCount = serializers.IntegerField()
    slots = SchoolCalendarBookableSlotSerializer(many=True)


class SchoolCalendarInstructorPreferencesRequestSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField(required=False)
    preferredLessonDurationMinutes = serializers.IntegerField()

    def validate_preferredLessonDurationMinutes(self, value):
        return validate_slot_duration_choice(
            value,
            "Wybierz preferowaną długość zajęć: 60, 90 albo 120 minut.",
        )


class SchoolCalendarInstructorPreferencesResponseSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    preferredLessonDurationMinutes = serializers.IntegerField()


class SchoolCalendarBookableSlotCreateResponseSerializer(serializers.Serializer):
    instructorUuid = serializers.UUIDField()
    createdCount = serializers.IntegerField()
    slots = SchoolCalendarBookableSlotSerializer(many=True)
