from rest_framework import serializers

from apps.common.date_fields import BoundedDateField
from apps.common.query_serializers import resolve_date_range

from .calendar import CalendarEventSerializer


class MyCourseLessonProposalResponseSerializer(serializers.Serializer):
    accepted = serializers.BooleanField()


class LessonSlotQuerySerializer(serializers.Serializer):
    """The window and the lesson shape a free-slot search takes, for a learner or an instructor."""

    dateFrom = BoundedDateField(required=False)
    dateTo = BoundedDateField(required=False)
    durationMinutes = serializers.IntegerField(
        min_value=30,
        max_value=240,
        required=False,
        default=90,
    )
    stepMinutes = serializers.IntegerField(
        min_value=15,
        max_value=120,
        required=False,
        default=30,
    )

    def validate(self, attrs):
        return resolve_date_range(
            attrs, too_long_message="Zakres wyszukiwania może obejmować maksymalnie 31 dni."
        )


class MyCourseLessonSlotSerializer(serializers.Serializer):
    bookableSlotUuid = serializers.UUIDField()
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    vehicleUuid = serializers.UUIDField()
    vehicleName = serializers.CharField()


class MyCourseLessonSlotDaySerializer(serializers.Serializer):
    date = serializers.DateField()
    weekday = serializers.IntegerField(min_value=0, max_value=6)
    slots = MyCourseLessonSlotSerializer(many=True)


class MyCourseLessonSlotResponseSerializer(serializers.Serializer):
    courseUuid = serializers.UUIDField()
    instructorUuid = serializers.UUIDField()
    category = serializers.CharField()
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    durationMinutes = serializers.IntegerField()
    stepMinutes = serializers.IntegerField()
    durationPracticeUnits = serializers.FloatField()
    bookablePracticeUnits = serializers.FloatField()
    days = MyCourseLessonSlotDaySerializer(many=True)


class MyCourseLessonReservationSerializer(serializers.Serializer):
    bookableSlotUuid = serializers.UUIDField()
    startLocation = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    startLocationNote = serializers.CharField(
        max_length=1200,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )


class MyCourseLessonCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )


class MyCourseLessonRescheduleSerializer(serializers.Serializer):
    bookableSlotUuid = serializers.UUIDField()


class MyCourseCalendarRangeQuerySerializer(serializers.Serializer):
    dateFrom = BoundedDateField(required=False)
    dateTo = BoundedDateField(required=False)

    def validate(self, attrs):
        return resolve_date_range(
            attrs, too_long_message="Zakres kalendarza może obejmować maksymalnie 31 dni."
        )


class MyCourseCalendarEventSerializer(CalendarEventSerializer):
    vehicleName = serializers.CharField(required=False)
    category = serializers.CharField(required=False)
    # The practice hours a lesson took or a slot would take, so the client
    # compares them with bookablePracticeUnits instead of dividing minutes.
    durationPracticeUnits = serializers.FloatField()
    # Lesson-only metadata. The window is the school's answer, so the client
    # reads these instead of counting hours to the start on its own.
    isOwnLesson = serializers.BooleanField(required=False)
    proposalActionable = serializers.BooleanField(required=False)
    canReschedule = serializers.BooleanField(required=False)
    canCancel = serializers.BooleanField(required=False)
    cancellationCost = serializers.ChoiceField(choices=("free", "hours_forfeited"), required=False)
    freeChangeDeadlineAt = serializers.DateTimeField(required=False)
    # Bookable-slot-only metadata.
    bookableSlotUuid = serializers.UUIDField(required=False)
    vehicleUuid = serializers.UUIDField(required=False)
    canReserve = serializers.BooleanField(required=False)


class MyCourseCalendarLegendItemSerializer(serializers.Serializer):
    type = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class MyCourseCalendarRangeResponseSerializer(serializers.Serializer):
    courseUuid = serializers.UUIDField()
    # Null when the course has no course-level assigned instructor yet; the
    # learner's own lessons still render, only new bookable slots are absent.
    instructorUuid = serializers.UUIDField(allow_null=True)
    instructorName = serializers.CharField(allow_null=True)
    category = serializers.CharField()
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    timezone = serializers.CharField()
    bookablePracticeUnits = serializers.FloatField()
    cancellationPolicyHours = serializers.IntegerField()
    events = MyCourseCalendarEventSerializer(many=True)
    legend = MyCourseCalendarLegendItemSerializer(many=True)


class MyCourseBookableDaysResponseSerializer(serializers.Serializer):
    courseUuid = serializers.UUIDField()
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    bookableDays = serializers.ListField(child=serializers.DateField())
