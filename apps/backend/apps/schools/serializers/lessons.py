from datetime import datetime, timedelta

from django.utils import timezone
from rest_framework import serializers

from apps.common.aware_datetimes import to_real_utc

from ..models import DrivingLesson, DrivingLessonStatus
from ..presenters.users import get_user_display_name
from .lesson_fields import LessonDisplayFieldsMixin


class DrivingLessonSerializer(LessonDisplayFieldsMixin, serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    date = serializers.SerializerMethodField()
    startTime = serializers.SerializerMethodField()
    endTime = serializers.SerializerMethodField()
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.SerializerMethodField()
    studentPhone = serializers.SerializerMethodField()
    instructorName = serializers.SerializerMethodField()
    vehicleName = serializers.SerializerMethodField()
    vehicleUnavailable = serializers.SerializerMethodField()
    category = serializers.CharField(source="category.code")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    sourceType = serializers.SerializerMethodField()
    courseEnrollmentUuid = serializers.SerializerMethodField()
    drivingHourBalanceUuid = serializers.SerializerMethodField()
    serviceName = serializers.SerializerMethodField()
    instructorUuid = serializers.UUIDField(source="instructor.user.uuid", allow_null=True)
    vehicleUuid = serializers.UUIDField(source="vehicle.uuid", allow_null=True)
    practiceUnits = serializers.FloatField(source="practice_units")
    topic = serializers.CharField()
    topicLabel = serializers.CharField(source="get_topic_display")
    startLocation = serializers.CharField(source="start_location", allow_blank=True)
    startLocationNote = serializers.CharField(
        source="start_location_note",
        allow_blank=True,
    )
    cancellationReason = serializers.CharField(source="cancellation_reason", allow_blank=True)
    completionNote = serializers.CharField(source="completion_note", allow_blank=True)
    completedByName = serializers.SerializerMethodField()
    completedAt = serializers.DateTimeField(source="completed_at", allow_null=True)
    scheduledBackdatedAt = serializers.DateTimeField(
        source="scheduled_backdated_at", allow_null=True
    )
    scheduledBackdatedByName = serializers.SerializerMethodField()
    noShowNote = serializers.CharField(source="no_show_note", allow_blank=True)
    noShowMarkedByName = serializers.SerializerMethodField()
    noShowMarkedAt = serializers.DateTimeField(source="no_show_marked_at", allow_null=True)
    canComplete = serializers.SerializerMethodField()
    canMarkNoShow = serializers.SerializerMethodField()
    canReschedule = serializers.SerializerMethodField()
    canCancel = serializers.SerializerMethodField()
    requiresStudentConfirmation = serializers.SerializerMethodField()
    confirmationDeadlineAt = serializers.SerializerMethodField()
    canAcceptProposal = serializers.SerializerMethodField()
    canDeclineProposal = serializers.SerializerMethodField()

    class Meta:
        model = DrivingLesson
        fields = (
            "uuid",
            "status",
            "date",
            "startTime",
            "endTime",
            "studentName",
            "studentEmail",
            "studentPhone",
            "instructorName",
            "vehicleName",
            "vehicleUnavailable",
            "category",
            "schoolUuid",
            "schoolName",
            "sourceType",
            "courseEnrollmentUuid",
            "drivingHourBalanceUuid",
            "serviceName",
            "instructorUuid",
            "vehicleUuid",
            "practiceUnits",
            "topic",
            "topicLabel",
            "startLocation",
            "startLocationNote",
            "cancellationReason",
            "completionNote",
            "completedByName",
            "completedAt",
            "scheduledBackdatedAt",
            "scheduledBackdatedByName",
            "noShowNote",
            "noShowMarkedByName",
            "noShowMarkedAt",
            "canComplete",
            "canMarkNoShow",
            "canReschedule",
            "canCancel",
            "requiresStudentConfirmation",
            "confirmationDeadlineAt",
            "canAcceptProposal",
            "canDeclineProposal",
        )

    def get_studentEmail(self, lesson) -> str:
        student = lesson.get_student()
        return student.email if student is not None else ""

    def get_studentPhone(self, lesson) -> str:
        student = lesson.get_student()
        return student.phone if student is not None else ""

    def get_sourceType(self, lesson) -> str:
        return lesson.source_type

    def get_courseEnrollmentUuid(self, lesson) -> str | None:
        if not lesson.enrollment_id:
            return None
        return str(lesson.enrollment.uuid)

    def get_drivingHourBalanceUuid(self, lesson) -> str | None:
        if not lesson.driving_hour_balance_id:
            return None
        return str(lesson.driving_hour_balance.uuid)

    def get_serviceName(self, lesson) -> str:
        if not lesson.driving_hour_balance_id:
            return ""
        return lesson.driving_hour_balance.service.name

    def get_completedByName(self, lesson) -> str:
        if lesson.completed_by_id:
            return get_user_display_name(lesson.completed_by)
        return ""

    def get_scheduledBackdatedByName(self, lesson) -> str:
        if lesson.scheduled_backdated_by_id:
            return get_user_display_name(lesson.scheduled_backdated_by)
        return ""

    def get_noShowMarkedByName(self, lesson) -> str:
        if lesson.no_show_marked_by_id:
            return get_user_display_name(lesson.no_show_marked_by)
        return ""

    def get_canComplete(self, lesson) -> bool:
        if lesson.status != DrivingLessonStatus.SCHEDULED:
            return False
        # A lesson outcome cannot precede the lesson, and both clients render
        # the close actions straight off this flag, so it mirrors the service.
        if lesson.starts_at > timezone.now():
            return False
        can_complete = self.context.get("can_complete_lesson")
        if can_complete is None:
            return False
        return can_complete(lesson)

    def get_canMarkNoShow(self, lesson) -> bool:
        if lesson.status != DrivingLessonStatus.SCHEDULED:
            return False
        if lesson.starts_at > timezone.now():
            return False
        can_mark_no_show = self.context.get("can_mark_no_show_lesson")
        if can_mark_no_show is None:
            return False
        return can_mark_no_show(lesson)

    def get_canReschedule(self, lesson) -> bool:
        if lesson.status not in (
            DrivingLessonStatus.PROPOSED,
            DrivingLessonStatus.SCHEDULED,
        ):
            return False
        can_manage = self.context.get("can_manage_lesson")
        return bool(can_manage and can_manage(lesson))

    def get_canCancel(self, lesson) -> bool:
        if lesson.status not in (
            DrivingLessonStatus.PROPOSED,
            DrivingLessonStatus.SCHEDULED,
        ):
            return False
        can_manage = self.context.get("can_manage_lesson")
        return bool(can_manage and can_manage(lesson))

    def get_requiresStudentConfirmation(self, lesson) -> bool:
        return lesson.status == DrivingLessonStatus.PROPOSED

    def get_confirmationDeadlineAt(self, lesson) -> datetime | None:
        if lesson.status != DrivingLessonStatus.PROPOSED:
            return None
        return lesson.starts_at - timedelta(hours=24)

    def _can_current_user_respond(self, lesson):
        if lesson.status != DrivingLessonStatus.PROPOSED:
            return False

        request = self.context.get("request")
        user = getattr(request, "user", None)
        if user is None or not getattr(user, "is_authenticated", False):
            return False

        student = lesson.get_student()
        return bool(student and student.pk == user.pk)

    def get_canAcceptProposal(self, lesson) -> bool:
        return self._can_current_user_respond(lesson)

    def get_canDeclineProposal(self, lesson) -> bool:
        return self._can_current_user_respond(lesson)


class SchoolDrivingLessonListResponseSerializer(serializers.Serializer):
    items = DrivingLessonSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DrivingLessonWriteSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(required=False)
    drivingHourBalanceUuid = serializers.UUIDField(required=False)
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    vehicleUuid = serializers.UUIDField(required=False, allow_null=True)
    category = serializers.CharField(required=False, max_length=16)
    startsAt = serializers.DateTimeField(required=False)
    endsAt = serializers.DateTimeField(required=False)
    topic = serializers.ChoiceField(
        choices=DrivingLesson._meta.get_field("topic").choices,
        required=False,
    )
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
    requiresStudentConfirmation = serializers.BooleanField(required=False, default=False)
    extendAvailability = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs):
        starts_at = attrs.get("startsAt")
        ends_at = attrs.get("endsAt")
        # Compare on the real UTC instant, not the Europe/Warsaw wall clock:
        # both fields share one tzinfo instance, so a naive `<=` here ignores
        # `fold` and misreads the autumn DST hour (apps/common/aware_datetimes.py).
        if starts_at and ends_at and to_real_utc(ends_at) <= to_real_utc(starts_at):
            raise serializers.ValidationError(
                {"endsAt": "Godzina zakończenia musi być późniejsza niż rozpoczęcia."},
                code="end_before_start",
            )
        if attrs.get("enrollmentUuid") and attrs.get("drivingHourBalanceUuid"):
            raise serializers.ValidationError(
                {
                    "fields": (
                        "Lekcja może korzystać z kursu albo salda godzin, "
                        "ale nie z obu źródeł jednocześnie."
                    )
                },
                code="lesson_source_ambiguous",
            )
        return attrs


class DrivingLessonBackdatedCreateSerializer(serializers.Serializer):
    """Payload for recording a lesson that already happened.

    Not a subclass of the write serializer: a lesson that already happened is never a pending proposal, and it is created and completed in one request.
    """

    enrollmentUuid = serializers.UUIDField(required=False)
    drivingHourBalanceUuid = serializers.UUIDField(required=False)
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    vehicleUuid = serializers.UUIDField(required=False, allow_null=True)
    category = serializers.CharField(required=False, max_length=16)
    startsAt = serializers.DateTimeField(required=False)
    endsAt = serializers.DateTimeField(required=False)
    topic = serializers.ChoiceField(
        choices=DrivingLesson._meta.get_field("topic").choices,
        required=False,
    )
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
    extendAvailability = serializers.BooleanField(required=False, default=False)
    completionNote = serializers.CharField(
        max_length=1200,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )

    def validate(self, attrs):
        starts_at = attrs.get("startsAt")
        ends_at = attrs.get("endsAt")
        # Compare on the real UTC instant, not the Europe/Warsaw wall clock:
        # both fields share one tzinfo instance, so a naive `<=` here ignores
        # `fold` and misreads the autumn DST hour (apps/common/aware_datetimes.py).
        if starts_at and ends_at and to_real_utc(ends_at) <= to_real_utc(starts_at):
            raise serializers.ValidationError(
                {"endsAt": "Godzina zakończenia musi być późniejsza niż rozpoczęcia."},
                code="end_before_start",
            )
        if attrs.get("enrollmentUuid") and attrs.get("drivingHourBalanceUuid"):
            raise serializers.ValidationError(
                {
                    "fields": (
                        "Lekcja może korzystać z kursu albo salda godzin, "
                        "ale nie z obu źródeł jednocześnie."
                    )
                },
                code="lesson_source_ambiguous",
            )
        return attrs


class DrivingLessonCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=255, allow_blank=False)


class DrivingLessonCompleteSerializer(serializers.Serializer):
    completionNote = serializers.CharField(
        max_length=1200,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )


class DrivingLessonNoShowSerializer(serializers.Serializer):
    note = serializers.CharField(
        max_length=1200,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )


class MyCourseLessonProposalResponseSerializer(serializers.Serializer):
    accepted = serializers.BooleanField()


class MyCourseLessonSlotQuerySerializer(serializers.Serializer):
    dateFrom = serializers.DateField(required=False)
    dateTo = serializers.DateField(required=False)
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
        date_from = attrs.get("dateFrom") or timezone.localdate()
        date_to = attrs.get("dateTo") or date_from + timedelta(days=13)
        if date_to < date_from:
            raise serializers.ValidationError(
                {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."},
                code="date_to_before_date_from",
            )
        if (date_to - date_from).days > 30:
            raise serializers.ValidationError(
                {"dateTo": "Zakres wyszukiwania może obejmować maksymalnie 31 dni."},
                code="date_range_too_long",
            )
        attrs["dateFrom"] = date_from
        attrs["dateTo"] = date_to
        return attrs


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
    dateFrom = serializers.DateField(required=False)
    dateTo = serializers.DateField(required=False)

    def validate(self, attrs):
        date_from = attrs.get("dateFrom") or timezone.localdate()
        date_to = attrs.get("dateTo") or date_from + timedelta(days=13)
        if date_to < date_from:
            raise serializers.ValidationError(
                {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."},
                code="date_to_before_date_from",
            )
        if (date_to - date_from).days > 30:
            raise serializers.ValidationError(
                {"dateTo": "Zakres kalendarza może obejmować maksymalnie 31 dni."},
                code="date_range_too_long",
            )
        attrs["dateFrom"] = date_from
        attrs["dateTo"] = date_to
        return attrs


class MyCourseCalendarEventSerializer(serializers.Serializer):
    type = serializers.CharField()
    uuid = serializers.CharField(allow_blank=True)
    date = serializers.DateField()
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    title = serializers.CharField()
    subtitle = serializers.CharField(allow_blank=True)
    status = serializers.CharField(allow_blank=True)
    statusLabel = serializers.CharField(allow_blank=True)
    tone = serializers.CharField()
    note = serializers.CharField(allow_blank=True)
    isBlocking = serializers.BooleanField()
    source = serializers.CharField(allow_blank=True)
    instructorUuid = serializers.UUIDField(allow_null=True)
    instructorName = serializers.CharField()
    vehicleName = serializers.CharField(required=False)
    category = serializers.CharField(required=False)
    # Lesson-only metadata. The window is the school's answer, so the client
    # reads these three instead of counting hours to the start on its own.
    isOwnLesson = serializers.BooleanField(required=False)
    proposalActionable = serializers.BooleanField(required=False)
    canReschedule = serializers.BooleanField(required=False)
    canCancel = serializers.BooleanField(required=False)
    cancellationCost = serializers.ChoiceField(choices=("free", "hours_forfeited"), required=False)
    # Bookable-slot-only metadata.
    bookableSlotUuid = serializers.UUIDField(required=False)
    vehicleUuid = serializers.UUIDField(required=False)
    durationMinutes = serializers.IntegerField(required=False)
    canReserve = serializers.BooleanField(required=False)


class MyCourseCalendarLegendItemSerializer(serializers.Serializer):
    type = serializers.CharField()
    label = serializers.CharField()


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
