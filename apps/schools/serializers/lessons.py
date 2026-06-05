from ..presenters.users import get_user_display_name
from .common import (
    DrivingLesson,
    serializers,
    timezone,
)


class DrivingLessonSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    date = serializers.SerializerMethodField()
    startTime = serializers.SerializerMethodField()
    endTime = serializers.SerializerMethodField()
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    instructorName = serializers.SerializerMethodField()
    vehicleName = serializers.SerializerMethodField()
    category = serializers.CharField(source="category.code")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    courseEnrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    instructorUuid = serializers.UUIDField(source="instructor.user.uuid", allow_null=True)
    vehicleUuid = serializers.UUIDField(source="vehicle.uuid", allow_null=True)
    practiceUnits = serializers.IntegerField(source="practice_units")
    cancellationReason = serializers.CharField(source="cancellation_reason", allow_blank=True)
    canComplete = serializers.SerializerMethodField()
    canReschedule = serializers.SerializerMethodField()
    canCancel = serializers.SerializerMethodField()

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
            "instructorName",
            "vehicleName",
            "category",
            "schoolUuid",
            "schoolName",
            "courseEnrollmentUuid",
            "instructorUuid",
            "vehicleUuid",
            "practiceUnits",
            "cancellationReason",
            "canComplete",
            "canReschedule",
            "canCancel",
        )

    def _local_start(self, lesson):
        return timezone.localtime(lesson.starts_at)

    def _local_end(self, lesson):
        return timezone.localtime(lesson.ends_at)

    def get_status(self, lesson):
        return lesson.status.lower()

    def get_date(self, lesson):
        return self._local_start(lesson).date().isoformat()

    def get_startTime(self, lesson):
        return self._local_start(lesson).strftime("%H:%M:%S")

    def get_endTime(self, lesson):
        return self._local_end(lesson).strftime("%H:%M:%S")

    def get_studentName(self, lesson):
        return get_user_display_name(lesson.enrollment.user)

    def get_instructorName(self, lesson):
        if lesson.instructor_id:
            return get_user_display_name(lesson.instructor.user)
        return lesson.enrollment.instructor_name or "Instruktor nieprzypisany"

    def get_vehicleName(self, lesson):
        if lesson.vehicle_id:
            return f"{lesson.vehicle.brand} {lesson.vehicle.model}"
        return "Pojazd nieprzypisany"

    def get_canComplete(self, lesson):
        can_complete = self.context.get("can_complete_lesson")
        if can_complete is None:
            return False
        return can_complete(lesson)

    def get_canReschedule(self, lesson):
        can_manage = self.context.get("can_manage_lesson")
        return bool(can_manage and can_manage(lesson))

    def get_canCancel(self, lesson):
        can_manage = self.context.get("can_manage_lesson")
        return bool(can_manage and can_manage(lesson))


class SchoolDrivingLessonListResponseSerializer(serializers.Serializer):
    items = DrivingLessonSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DrivingLessonWriteSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(required=False)
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    vehicleUuid = serializers.UUIDField(required=False, allow_null=True)
    category = serializers.CharField(required=False, max_length=16)
    startsAt = serializers.DateTimeField(required=False)
    endsAt = serializers.DateTimeField(required=False)
    practiceUnits = serializers.IntegerField(required=False, min_value=1, max_value=10)

    def validate(self, attrs):
        starts_at = attrs.get("startsAt")
        ends_at = attrs.get("endsAt")
        if starts_at and ends_at and ends_at <= starts_at:
            raise serializers.ValidationError(
                {"endsAt": "Godzina zakończenia musi być późniejsza niż rozpoczęcia."}
            )
        return attrs


class DrivingLessonCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=255, allow_blank=False)
