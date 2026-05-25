import uuid
from datetime import time

from django.utils import timezone
from rest_framework import serializers

from apps.licensing.models import LicenseCategory
from apps.licensing.services import build_eligibility

from .constants import EMPTY_WORK_PERMISSIONS, WORK_PERMISSION_LABELS
from .models import (
    AvailabilityWeekday,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseEnrollmentStatus,
    CoursePayment,
    CourseRequirementStatus,
    DrivingLesson,
    DrivingLessonStatus,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolAnnouncement,
    SchoolAnnouncementVisibility,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)


class WorkPermissionsSerializerMixin:
    permissions = serializers.SerializerMethodField()

    def get_permissions(self, membership):
        return {**EMPTY_WORK_PERMISSIONS, **(membership.permissions or {})}


class DashboardNavSchoolSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "name")


class DashboardNavStateSerializer(serializers.Serializer):
    hideLearningSection = serializers.BooleanField()
    unreadNotificationsCount = serializers.IntegerField(min_value=0)
    schools = DashboardNavSchoolSerializer(many=True)
    hasEnrollments = serializers.BooleanField()


class SchoolMembershipSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "schoolName", "city", "permissions")


class SchoolMembershipDetailSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    joinCode = serializers.CharField(source="school.join_code")
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    street = serializers.CharField(source="school.street")
    postalCode = serializers.CharField(source="school.postal_code")
    phone = serializers.CharField(source="school.phone")
    email = serializers.EmailField(source="school.email")

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "schoolName",
            "city",
            "street",
            "postalCode",
            "phone",
            "email",
            "joinCode",
            "permissions",
        )


class SchoolStaffMemberSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    status = serializers.SerializerMethodField()
    joinDate = serializers.SerializerMethodField()
    schoolUuid = serializers.UUIDField(source="school.uuid")

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "position",
            "status",
            "joinDate",
            "permissions",
            "schoolUuid",
        )

    def get_status(self, membership):
        return "ACTIVE" if membership.is_active else "INACTIVE"

    def get_joinDate(self, membership):
        return membership.created_at.date().isoformat()


class StaffStudentSummarySerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    fullName = serializers.CharField()
    email = serializers.EmailField()
    category = serializers.CharField()
    courseLabel = serializers.CharField()
    nextLessonAt = serializers.DateTimeField(allow_null=True)


class SchoolStaffDetailSerializer(SchoolStaffMemberSerializer):
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    categories = serializers.JSONField()
    activeStudents = serializers.SerializerMethodField()
    upcomingLessons = serializers.SerializerMethodField()
    lessonHistory = serializers.SerializerMethodField()
    weeklyAvailability = serializers.SerializerMethodField()
    dateExceptions = serializers.SerializerMethodField()

    class Meta(SchoolStaffMemberSerializer.Meta):
        fields = SchoolStaffMemberSerializer.Meta.fields + (
            "phoneNumber",
            "categories",
            "activeStudents",
            "upcomingLessons",
            "lessonHistory",
            "weeklyAvailability",
            "dateExceptions",
        )

    def _lessons(self, membership, attr, status=None, limit=8):
        lessons = getattr(membership, attr, None)
        if lessons is None:
            queryset = membership.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            )
            if status is not None:
                queryset = queryset.filter(status=status)
            lessons = queryset.order_by("starts_at", "id")[:limit]
        return DrivingLessonSerializer(list(lessons)[:limit], many=True).data

    def get_activeStudents(self, membership):
        enrollments = getattr(membership, "prefetched_active_student_enrollments", None)
        if enrollments is None:
            enrollments = (
                CourseEnrollment.objects.filter(
                    school=membership.school,
                    driving_lessons__instructor=membership,
                    status=CourseEnrollmentStatus.ACTIVE,
                )
                .select_related("user")
                .distinct()
                .order_by("user__last_name", "user__first_name", "user__email")[:8]
            )
        return StaffStudentSummarySerializer(
            [
                {
                    "uuid": enrollment.uuid,
                    "fullName": get_user_display_name(enrollment.user),
                    "email": enrollment.user.email,
                    "category": enrollment.category,
                    "courseLabel": enrollment.course_label,
                    "nextLessonAt": enrollment.next_lesson_at,
                }
                for enrollment in enrollments
            ],
            many=True,
        ).data

    def get_upcomingLessons(self, membership):
        return self._lessons(
            membership,
            "prefetched_upcoming_staff_lessons",
            status=DrivingLessonStatus.SCHEDULED,
            limit=8,
        )

    def get_lessonHistory(self, membership):
        lessons = getattr(membership, "prefetched_staff_lesson_history", None)
        if lessons is None:
            lessons = membership.driving_lessons.exclude(
                status=DrivingLessonStatus.SCHEDULED,
            ).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            ).order_by("-starts_at", "-id")[:8]
        return DrivingLessonSerializer(list(lessons)[:8], many=True).data

    def get_weeklyAvailability(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=True)
        return build_weekly_availability(slots)

    def get_dateExceptions(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=False)
        return build_date_exceptions(slots)


class SchoolStaffListResponseSerializer(serializers.Serializer):
    items = SchoolStaffMemberSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    pendingRequestsCount = serializers.IntegerField(min_value=0)


class SchoolStaffJoinRequestSerializer(serializers.ModelSerializer):
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    requestDate = serializers.DateTimeField(source="requested_at")

    class Meta:
        model = SchoolStaffJoinRequest
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "phoneNumber",
            "requestDate",
            "status",
        )


class SchoolStaffJoinRequestCreateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32, write_only=True)

    default_error_messages = {
        "invalid_code": "Nie znaleziono aktywnej szkoły o podanym kodzie.",
        "already_member": "Jesteś już pracownikiem tej szkoły.",
    }

    def validate_code(self, value):
        normalized_code = "".join(ch for ch in value.upper() if ch.isalnum())
        if len(normalized_code) != 10:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        school = DrivingSchool.objects.filter(
            join_code=normalized_code,
            is_active=True,
        ).first()
        if school is None:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        return school

    def validate(self, attrs):
        request = self.context["request"]
        school = attrs["code"]

        if SchoolStaffMembership.objects.filter(
            user=request.user,
            school=school,
            is_active=True,
        ).exists():
            raise serializers.ValidationError(self.error_messages["already_member"])

        attrs["school"] = school
        attrs["existingRequest"] = SchoolStaffJoinRequest.objects.filter(
            user=request.user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
        ).first()
        return attrs

    def create(self, validated_data):
        existing_request = validated_data.get("existingRequest")
        if existing_request is not None:
            self.request_created = False
            return existing_request

        self.request_created = True
        return SchoolStaffJoinRequest.objects.create(
            user=self.context["request"].user,
            school=validated_data["school"],
        )

    def to_representation(self, instance):
        return SchoolStaffJoinRequestSerializer(instance).data


def get_user_display_name(user):
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email


class SchoolAnnouncementSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="published_at")
    authorName = serializers.SerializerMethodField()
    editedAt = serializers.DateTimeField(source="edited_at", allow_null=True)
    preview = serializers.SerializerMethodField()

    class Meta:
        model = SchoolAnnouncement
        fields = (
            "uuid",
            "title",
            "content",
            "date",
            "pinned",
            "visibility",
            "authorName",
            "editedAt",
            "preview",
        )

    def get_authorName(self, announcement):
        if announcement.author_id:
            return get_user_display_name(announcement.author)
        return "Nieznany autor"

    def get_preview(self, announcement):
        return announcement.content[:180]


class SchoolAnnouncementWriteSerializer(serializers.ModelSerializer):
    publishedAt = serializers.DateTimeField(
        source="published_at",
        required=False,
        allow_null=True,
    )
    visibility = serializers.ChoiceField(
        choices=SchoolAnnouncementVisibility.choices,
        required=False,
    )

    class Meta:
        model = SchoolAnnouncement
        fields = ("title", "content", "pinned", "visibility", "publishedAt")
        extra_kwargs = {
            "title": {"min_length": 10, "max_length": 150},
            "content": {"min_length": 10, "max_length": 1000},
            "pinned": {"required": False},
        }

    def validate_publishedAt(self, value):
        return value or timezone.now()


class SchoolVehicleSerializer(serializers.ModelSerializer):
    registrationNumber = serializers.CharField(
        source="registration_number",
        allow_blank=True,
    )
    licenseCategory = serializers.CharField(source="license_category.code")
    licenseCategoryName = serializers.CharField(source="license_category.name")
    inspectionValidUntil = serializers.DateField(
        source="inspection_valid_until",
        allow_null=True,
    )
    insuranceValidUntil = serializers.DateField(
        source="insurance_valid_until",
        allow_null=True,
    )
    serviceNotes = serializers.CharField(source="service_notes", allow_blank=True)
    isActive = serializers.BooleanField(source="is_active")
    scheduledLessonsCount = serializers.SerializerMethodField()
    completedLessonsCount = serializers.SerializerMethodField()

    class Meta:
        model = SchoolVehicle
        fields = (
            "uuid",
            "brand",
            "model",
            "year",
            "registrationNumber",
            "licenseCategory",
            "licenseCategoryName",
            "transmission",
            "status",
            "inspectionValidUntil",
            "insuranceValidUntil",
            "serviceNotes",
            "isActive",
            "scheduledLessonsCount",
            "completedLessonsCount",
        )

    def get_scheduledLessonsCount(self, vehicle):
        return getattr(vehicle, "scheduled_lessons_count", 0)

    def get_completedLessonsCount(self, vehicle):
        return getattr(vehicle, "completed_lessons_count", 0)


class SchoolVehicleWriteSerializer(serializers.Serializer):
    brand = serializers.CharField(max_length=120, trim_whitespace=True)
    model = serializers.CharField(max_length=120, trim_whitespace=True)
    year = serializers.IntegerField(min_value=1950, max_value=2100)
    registrationNumber = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=32,
        trim_whitespace=True,
    )
    licenseCategory = serializers.CharField(max_length=16, trim_whitespace=True)
    transmission = serializers.ChoiceField(
        choices=VehicleTransmission.values,
        default=VehicleTransmission.MANUAL,
        required=False,
    )
    status = serializers.ChoiceField(
        choices=SchoolVehicleStatus.values,
        default=SchoolVehicleStatus.ACTIVE,
        required=False,
    )
    inspectionValidUntil = serializers.DateField(required=False, allow_null=True)
    insuranceValidUntil = serializers.DateField(required=False, allow_null=True)
    serviceNotes = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
        trim_whitespace=True,
    )

    default_error_messages = {
        "invalid_category": "Wybrana kategoria prawa jazdy nie istnieje.",
        "duplicate_registration": (
            "Pojazd z tym numerem rejestracyjnym już istnieje w tej szkole."
        ),
    }

    def validate_brand(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError("Marka musi mieć co najmniej 2 znaki.")
        return value.strip()

    def validate_model(self, value):
        if len(value.strip()) < 1:
            raise serializers.ValidationError("Model jest wymagany.")
        return value.strip()

    def validate_licenseCategory(self, value):
        return value.strip().upper()

    def validate_registrationNumber(self, value):
        return " ".join(value.upper().split())

    def validate(self, attrs):
        school = self.context["school"]
        instance = self.context.get("instance")

        category_code = attrs.get("licenseCategory")
        if category_code:
            try:
                attrs["license_category"] = LicenseCategory.objects.get(
                    code=category_code,
                    is_active=True,
                )
            except LicenseCategory.DoesNotExist as exc:
                raise serializers.ValidationError(
                    {"licenseCategory": self.error_messages["invalid_category"]}
                ) from exc

        registration_number = attrs.get("registrationNumber")
        if registration_number:
            existing = SchoolVehicle.objects.filter(
                school=school,
                registration_number=registration_number,
            )
            if instance is not None:
                existing = existing.exclude(pk=instance.pk)
            if existing.exists():
                raise serializers.ValidationError(
                    {
                        "registrationNumber": self.error_messages[
                            "duplicate_registration"
                        ]
                    }
                )

        return attrs

    def save(self, *, school, instance=None):
        data = dict(self.validated_data)
        license_category = data.pop("license_category")
        data.pop("licenseCategory", None)
        registration_number = data.pop("registrationNumber", "")
        inspection_valid_until = data.pop("inspectionValidUntil", None)
        insurance_valid_until = data.pop("insuranceValidUntil", None)
        service_notes = data.pop("serviceNotes", "")
        status = data.get("status", SchoolVehicleStatus.ACTIVE)

        payload = {
            **data,
            "school": school,
            "license_category": license_category,
            "registration_number": registration_number,
            "inspection_valid_until": inspection_valid_until,
            "insurance_valid_until": insurance_valid_until,
            "service_notes": service_notes,
            "is_active": status == SchoolVehicleStatus.ACTIVE,
        }

        if instance is None:
            return SchoolVehicle.objects.create(**payload)

        for field, value in payload.items():
            if field == "school":
                continue
            setattr(instance, field, value)
        instance.save()
        return instance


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


WEEKDAY_KEYS = (
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
)
WEEKDAY_KEY_TO_VALUE = {
    "MONDAY": AvailabilityWeekday.MONDAY,
    "TUESDAY": AvailabilityWeekday.TUESDAY,
    "WEDNESDAY": AvailabilityWeekday.WEDNESDAY,
    "THURSDAY": AvailabilityWeekday.THURSDAY,
    "FRIDAY": AvailabilityWeekday.FRIDAY,
    "SATURDAY": AvailabilityWeekday.SATURDAY,
    "SUNDAY": AvailabilityWeekday.SUNDAY,
}
WEEKDAY_VALUE_TO_KEY = {value: key for key, value in WEEKDAY_KEY_TO_VALUE.items()}


def empty_weekly_availability():
    return {day: {"enabled": False, "ranges": []} for day in WEEKDAY_KEYS}


def format_availability_time(value):
    return value.strftime("%H:%M")


def build_weekly_availability(slots):
    availability = empty_weekly_availability()
    for slot in slots:
        if slot.weekday is None or not slot.is_available:
            continue

        day_key = WEEKDAY_VALUE_TO_KEY.get(slot.weekday)
        if day_key is None:
            continue

        availability[day_key]["enabled"] = True
        availability[day_key]["ranges"].append(
            {
                "from": format_availability_time(slot.starts_at),
                "to": format_availability_time(slot.ends_at),
            }
        )

    for day in availability.values():
        day["ranges"].sort(key=lambda item: item["from"])
    return availability


def build_date_exceptions(slots):
    return [
        {
            "uuid": str(slot.uuid),
            "date": slot.date.isoformat(),
            "from": format_availability_time(slot.starts_at),
            "to": format_availability_time(slot.ends_at),
            "isAvailable": slot.is_available,
            "note": slot.note,
        }
        for slot in slots
        if slot.date is not None
    ]


class AvailabilityWriteSerializer(serializers.Serializer):
    weeklyAvailability = serializers.DictField(required=False)
    dateExceptions = serializers.ListField(
        child=serializers.DictField(),
        required=False,
    )

    default_error_messages = {
        "invalid_weekday": "Nieprawidłowy dzień tygodnia.",
        "invalid_time": "Godzina musi mieć format HH:mm.",
        "invalid_range": "Godzina zakończenia musi być późniejsza niż rozpoczęcia.",
        "missing_range": "Włączony dzień musi mieć co najmniej jeden zakres godzin.",
        "overlap": "Zakresy dostępności nie mogą na siebie nachodzić.",
    }

    def _parse_time(self, value):
        if not isinstance(value, str):
            raise serializers.ValidationError(self.error_messages["invalid_time"])
        try:
            parsed = time.fromisoformat(value.strip())
        except ValueError as exc:
            raise serializers.ValidationError(self.error_messages["invalid_time"]) from exc
        return parsed.replace(second=0, microsecond=0)

    def _validate_ranges(self, ranges):
        if not isinstance(ranges, list):
            raise serializers.ValidationError(self.error_messages["missing_range"])

        normalized_ranges = []
        for availability_range in ranges:
            if not isinstance(availability_range, dict):
                raise serializers.ValidationError(self.error_messages["invalid_range"])
            starts_at = self._parse_time(availability_range.get("from"))
            ends_at = self._parse_time(availability_range.get("to"))
            if ends_at <= starts_at:
                raise serializers.ValidationError(self.error_messages["invalid_range"])
            normalized_ranges.append({"from": starts_at, "to": ends_at})

        normalized_ranges.sort(key=lambda item: item["from"])
        previous_end = None
        for availability_range in normalized_ranges:
            if previous_end is not None and availability_range["from"] < previous_end:
                raise serializers.ValidationError(self.error_messages["overlap"])
            previous_end = availability_range["to"]
        return normalized_ranges

    def _validate_weekly_availability(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Nieprawidłowa struktura dostępności.")

        normalized = {}
        for day_key in WEEKDAY_KEYS:
            day_value = value.get(day_key, {})
            if not isinstance(day_value, dict):
                raise serializers.ValidationError(
                    {day_key: self.error_messages["invalid_weekday"]}
                )

            enabled = bool(day_value.get("enabled", False))
            ranges = (
                self._validate_ranges(day_value.get("ranges", []))
                if enabled
                else []
            )
            if enabled and not ranges:
                raise serializers.ValidationError(
                    {day_key: self.error_messages["missing_range"]}
                )
            normalized[day_key] = {"enabled": enabled, "ranges": ranges}

        return normalized

    def _validate_date_exceptions(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Nieprawidłowa struktura wyjątków.")

        normalized = []
        for item in value:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Nieprawidłowy wyjątek dostępności.")
            date_value = serializers.DateField().to_internal_value(item.get("date"))
            starts_at = self._parse_time(item.get("from"))
            ends_at = self._parse_time(item.get("to"))
            if ends_at <= starts_at:
                raise serializers.ValidationError(self.error_messages["invalid_range"])
            normalized.append(
                {
                    "date": date_value,
                    "starts_at": starts_at,
                    "ends_at": ends_at,
                    "is_available": bool(item.get("isAvailable", False)),
                    "note": str(item.get("note", ""))[:255],
                }
            )
        return normalized

    def validate(self, attrs):
        if "weeklyAvailability" in attrs:
            attrs["weeklyAvailability"] = self._validate_weekly_availability(
                attrs["weeklyAvailability"]
            )
        if "dateExceptions" in attrs:
            attrs["dateExceptions"] = self._validate_date_exceptions(
                attrs["dateExceptions"]
            )
        return attrs


class InstructorAvailabilityProfileSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())
    weeklyAvailability = serializers.DictField()
    dateExceptions = serializers.ListField(child=serializers.DictField())


class SchoolAvailabilitySerializer(serializers.Serializer):
    schoolAvailability = serializers.DictField()
    schoolDateExceptions = serializers.ListField(child=serializers.DictField())
    instructors = InstructorAvailabilityProfileSerializer(many=True)


class MyInstructorAvailabilitySerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())
    weeklyAvailability = serializers.DictField()
    dateExceptions = serializers.ListField(child=serializers.DictField())


class SchoolDashboardSerializer(serializers.Serializer):
    upcomingLessons = DrivingLessonSerializer(many=True)
    announcements = serializers.DictField()
    students = serializers.DictField()
    staff = serializers.DictField()
    vehicles = serializers.DictField()
    finances = serializers.ListField(child=serializers.DictField())
    reviews = serializers.DictField()
    myAvailability = serializers.DictField()
    schoolAvailability = serializers.DictField()


class SchoolFinancePaymentSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    enrollmentUuid = serializers.UUIDField()
    paymentUuid = serializers.UUIDField(allow_null=True)
    studentName = serializers.CharField()
    studentEmail = serializers.EmailField()
    courseLabel = serializers.CharField()
    category = serializers.CharField()
    categoryName = serializers.CharField()
    status = serializers.CharField()
    amount = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    totalPrice = serializers.IntegerField(min_value=0)
    paidAt = serializers.DateTimeField(allow_null=True)
    startedAt = serializers.DateField()


class SchoolFinanceCategorySummarySerializer(serializers.Serializer):
    category = serializers.CharField()
    categoryName = serializers.CharField()
    revenue = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paymentsCount = serializers.IntegerField(min_value=0)


class SchoolFinanceSummarySerializer(serializers.Serializer):
    monthlyRevenue = serializers.IntegerField(min_value=0)
    totalRevenue = serializers.IntegerField(min_value=0)
    outstandingAmount = serializers.IntegerField(min_value=0)
    paidCount = serializers.IntegerField(min_value=0)
    overdueCount = serializers.IntegerField(min_value=0)


class SchoolFinanceOverviewSerializer(serializers.Serializer):
    summary = SchoolFinanceSummarySerializer()
    monthlyRevenue = serializers.ListField(child=serializers.DictField())
    categoryTotals = SchoolFinanceCategorySummarySerializer(many=True)
    payments = SchoolFinancePaymentSerializer(many=True)


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    courseOfferUuid = serializers.UUIDField(source="course_offer.uuid", allow_null=True)
    selectedExtraUuids = serializers.JSONField(source="selected_extra_uuids")
    totalPrice = serializers.IntegerField(source="total_price")
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    nextLesson = serializers.SerializerMethodField()
    school = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "category",
            "courseLabel",
            "courseOfferUuid",
            "status",
            "school",
            "instructor",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "nextLesson",
            "selectedExtraUuids",
            "totalPrice",
            "progress",
            "payment",
            "exams",
        )

    def get_school(self, enrollment):
        return {
            "uuid": str(enrollment.school.uuid),
            "name": enrollment.school.name,
            "city": enrollment.school.city,
            "phone": enrollment.school.phone,
            "email": enrollment.school.email,
        }

    def get_nextLesson(self, enrollment):
        prefetched_lessons = getattr(enrollment, "prefetched_upcoming_lessons", None)
        if prefetched_lessons is not None:
            lesson = prefetched_lessons[0] if prefetched_lessons else None
        else:
            lesson = (
                DrivingLesson.objects.select_related(
                    "category",
                    "enrollment",
                    "enrollment__user",
                    "instructor",
                    "instructor__user",
                    "school",
                    "vehicle",
                )
                .filter(
                    enrollment=enrollment,
                    status=DrivingLessonStatus.SCHEDULED,
                    ends_at__gte=timezone.now(),
                )
                .order_by("starts_at", "id")
                .first()
            )

        if lesson is None:
            return None

        return DrivingLessonSerializer(lesson, context=self.context).data

    def get_instructor(self, enrollment):
        return {
            "name": enrollment.instructor_name or "Instruktor nieprzypisany",
            "phone": enrollment.instructor_phone or None,
        }

    def get_payment(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return None

        return {
            "status": payment.status,
            "amount": payment.amount,
            "provider": payment.provider,
            "providerReference": payment.provider_reference,
            "paidAt": payment.paid_at,
        }

    def get_exams(self, enrollment):
        exams = getattr(enrollment, "prefetched_course_exams", None)
        if exams is None:
            exams = enrollment.exams.select_related("enrollment", "enrollment__user").order_by(
                "scheduled_at",
                "created_at",
                "id",
            )
        return CourseExamSerializer(exams, many=True).data

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }


def is_user_minor(user, today=None):
    birth_date = getattr(user, "birth_date", None)
    if birth_date is None:
        return False

    today = today or timezone.localdate()
    age = today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )
    return age < 18


def get_requirement_status(enrollment):
    status, _ = CourseRequirementStatus.objects.get_or_create(enrollment=enrollment)
    return status


def get_enrollment_license_category(enrollment):
    course_offer = getattr(enrollment, "course_offer", None)
    category = getattr(course_offer, "category", None)
    if category is not None:
        return category

    return LicenseCategory.objects.filter(code=enrollment.category).first()


def is_guardian_consent_required(enrollment, category=None):
    category = category or get_enrollment_license_category(enrollment)
    if category is not None and not category.requires_guardian_consent_under_18:
        return False
    return is_user_minor(enrollment.user)


def get_required_course_document_types(enrollment):
    category = get_enrollment_license_category(enrollment)
    document_types = [
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
    ]

    if is_guardian_consent_required(enrollment, category):
        document_types.append(CourseDocumentType.GUARDIAN_CONSENT)

    if category is not None and category.requires_psychological_certificate:
        document_types.append(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE)

    return tuple(document_types)


def get_course_document_meta(document_type):
    if document_type == CourseDocumentType.PKK:
        return {
            "label": "Numer PKK",
            "description": (
                "Profil Kandydata na Kierowcę identyfikuje kursanta w urzędzie, "
                "OSK i WORD."
            ),
        }
    if document_type == CourseDocumentType.MEDICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie lekarskie",
            "description": "Potwierdzenie braku przeciwwskazań zdrowotnych do kierowania pojazdem.",
        }
    if document_type == CourseDocumentType.GUARDIAN_CONSENT:
        return {
            "label": "Zgoda rodzica lub opiekuna",
            "description": "Wymagana dla kursantów niepełnoletnich.",
        }
    if document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie psychologiczne",
            "description": "Wymagane dla kategorii zawodowych i ciężkich wskazanych w katalogu prawa jazdy.",
        }
    return {
        "label": "Inny dokument",
        "description": "Dodatkowy dokument wymagany przez szkołę.",
    }


def is_document_accepted(document):
    return document is not None and document.status == CourseDocumentStatus.ACCEPTED


def get_initial_document_defaults(document_type, requirement_status):
    status = CourseDocumentStatus.MISSING
    document_number = ""

    if document_type == CourseDocumentType.PKK and requirement_status.pkk_completed:
        status = CourseDocumentStatus.ACCEPTED
        document_number = requirement_status.pkk_number
    elif (
        document_type == CourseDocumentType.MEDICAL_CERTIFICATE
        and requirement_status.medical_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.GUARDIAN_CONSENT
        and requirement_status.guardian_consent_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE
        and requirement_status.psychological_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED

    return {"status": status, "document_number": document_number}


def sync_required_course_documents(enrollment):
    requirement_status = get_requirement_status(enrollment)
    for document_type in get_required_course_document_types(enrollment):
        CourseDocument.objects.get_or_create(
            enrollment=enrollment,
            type=document_type,
            defaults=get_initial_document_defaults(document_type, requirement_status),
        )

    return get_course_documents_for_enrollment(enrollment)


def get_course_documents_for_enrollment(enrollment):
    required_types = get_required_course_document_types(enrollment)
    required_order = {document_type: index for index, document_type in enumerate(required_types)}
    fallback_order = len(required_order)
    documents = list(
        CourseDocument.objects.filter(enrollment=enrollment)
        .select_related("verified_by", "enrollment", "enrollment__user")
        .order_by("type", "id")
    )
    return sorted(
        documents,
        key=lambda document: (
            required_order.get(document.type, fallback_order),
            document.type,
            document.id,
        ),
    )


def sync_requirement_status_from_documents(enrollment, *, updated_by):
    requirement_status = get_requirement_status(enrollment)
    documents_by_type = {
        document.type: document for document in CourseDocument.objects.filter(enrollment=enrollment)
    }
    pkk_document = documents_by_type.get(CourseDocumentType.PKK)

    requirement_status.pkk_completed = is_document_accepted(pkk_document)
    requirement_status.medical_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE)
    )
    requirement_status.guardian_consent_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT)
    )
    requirement_status.psychological_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE)
    )
    if pkk_document is not None:
        requirement_status.pkk_number = pkk_document.document_number
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "pkk_completed",
            "medical_certificate_completed",
            "guardian_consent_completed",
            "psychological_certificate_completed",
            "pkk_number",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


def build_requirement_item(key, label, completed, *, required=True, automatic=False, description=""):
    if not required:
        status = "NOT_REQUIRED"
    elif completed:
        status = "COMPLETED"
    else:
        status = "MISSING"

    return {
        "key": key,
        "label": label,
        "description": description,
        "status": status,
        "required": required,
        "automatic": automatic,
    }


def build_document_requirement_item(document_type, document, *, required=True):
    meta = get_course_document_meta(document_type)
    return build_requirement_item(
        document_type.lower(),
        meta["label"],
        is_document_accepted(document),
        required=required,
        description=meta["description"],
    )


def build_course_readiness_payload(enrollment):
    requirement_status = get_requirement_status(enrollment)
    required_document_types = get_required_course_document_types(enrollment)
    documents = sync_required_course_documents(enrollment)
    documents_by_type = {document.type: document for document in documents}
    guardian_required = CourseDocumentType.GUARDIAN_CONSENT in required_document_types
    psychological_certificate_required = (
        CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE in required_document_types
    )
    practice_completed = enrollment.practice_done >= enrollment.practice_required
    first_aid_completed = (
        requirement_status.first_aid_completed
        or enrollment.first_aid_done >= enrollment.first_aid_required
    )
    theory_completed = (
        requirement_status.theory_completed
        or requirement_status.theory_passed_in_word
        or enrollment.theory_done >= enrollment.theory_required
    )
    documents_ready = all(
        is_document_accepted(documents_by_type.get(document_type))
        for document_type in required_document_types
    )
    internal_theory_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_theory_exam_passed
    )
    internal_practical_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_practical_exam_passed
    )
    theory_exam_ready = documents_ready
    practical_exam_ready = (
        documents_ready
        and theory_completed
        and first_aid_completed
        and practice_completed
        and internal_theory_ready
        and internal_practical_ready
    )

    items = [
        build_document_requirement_item(
            CourseDocumentType.PKK,
            documents_by_type.get(CourseDocumentType.PKK),
        ),
        build_document_requirement_item(
            CourseDocumentType.MEDICAL_CERTIFICATE,
            documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE),
        ),
        build_document_requirement_item(
            CourseDocumentType.GUARDIAN_CONSENT,
            documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT),
            required=guardian_required,
        ),
    ]
    if psychological_certificate_required:
        items.append(
            build_document_requirement_item(
                CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE,
                documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE),
            )
        )

    items.extend(
        [
            build_requirement_item(
                "theory",
                "Teoria ukończona lub zdana w WORD",
                theory_completed,
                automatic=(
                    enrollment.theory_done >= enrollment.theory_required
                    or requirement_status.theory_passed_in_word
                ),
                description="Spełnione po ukończeniu teorii w aplikacji albo po oznaczeniu zdanej teorii w WORD.",
            ),
            build_requirement_item(
                "firstAid",
                "Pierwsza pomoc",
                first_aid_completed,
                automatic=enrollment.first_aid_done >= enrollment.first_aid_required,
            ),
            build_requirement_item(
                "practice",
                "Wymagane godziny praktyki",
                practice_completed,
                automatic=True,
                description=(
                    f"Zrealizowano {enrollment.practice_done} z "
                    f"{enrollment.practice_required} wymaganych godzin."
                ),
            ),
            build_requirement_item(
                "internalTheoryExam",
                "Egzamin wewnętrzny teoretyczny",
                requirement_status.internal_theory_exam_passed,
                required=requirement_status.internal_exam_required,
            ),
            build_requirement_item(
                "internalPracticalExam",
                "Egzamin wewnętrzny praktyczny",
                requirement_status.internal_practical_exam_passed,
                required=requirement_status.internal_exam_required,
            ),
            build_requirement_item(
                "theoryExamReady",
                "Gotowość do egzaminu teoretycznego",
                theory_exam_ready,
                automatic=True,
                description="Wymaga kompletu dokumentów formalnych.",
            ),
            build_requirement_item(
                "practicalExamReady",
                "Gotowość do egzaminu praktycznego",
                practical_exam_ready,
                automatic=True,
                description="Wymaga dokumentów, teorii, pierwszej pomocy, jazd i egzaminów wewnętrznych.",
            ),
        ]
    )

    if practical_exam_ready:
        summary_status = "READY_FOR_PRACTICAL_EXAM"
        badge_label = "Gotowy do egzaminu"
    elif not documents_ready:
        summary_status = "MISSING_DOCUMENTS"
        badge_label = "Brakuje dokumentów"
    elif not practice_completed:
        summary_status = "MISSING_LESSONS"
        badge_label = "Brakuje jazd"
    else:
        summary_status = "IN_PROGRESS"
        badge_label = "W trakcie"

    return {
        "status": summary_status,
        "badgeLabel": badge_label,
        "theoryExamReady": theory_exam_ready,
        "practicalExamReady": practical_exam_ready,
        "guardianConsentRequired": guardian_required,
        "psychologicalCertificateRequired": psychological_certificate_required,
        "pkkNumber": documents_by_type.get(CourseDocumentType.PKK).document_number
        if documents_by_type.get(CourseDocumentType.PKK) is not None
        else requirement_status.pkk_number,
        "notes": requirement_status.notes,
        "updatedAt": requirement_status.updated_at,
        "items": items,
        "documents": documents,
        "manual": requirement_status,
    }


class CourseDocumentSerializer(serializers.ModelSerializer):
    typeLabel = serializers.SerializerMethodField()
    typeDescription = serializers.SerializerMethodField()
    documentNumber = serializers.CharField(source="document_number", allow_blank=True)
    verifiedAt = serializers.DateTimeField(source="verified_at", allow_null=True)
    verifiedByName = serializers.SerializerMethodField()
    required = serializers.SerializerMethodField()

    class Meta:
        model = CourseDocument
        fields = (
            "uuid",
            "type",
            "typeLabel",
            "typeDescription",
            "status",
            "required",
            "documentNumber",
            "note",
            "verifiedAt",
            "verifiedByName",
        )

    def get_typeLabel(self, document):
        return get_course_document_meta(document.type)["label"]

    def get_typeDescription(self, document):
        return get_course_document_meta(document.type)["description"]

    def get_verifiedByName(self, document):
        if document.verified_by_id is None:
            return ""
        return get_user_display_name(document.verified_by)

    def get_required(self, document):
        required_types = self.context.get("required_document_types")
        if required_types is None:
            required_types_by_enrollment = self.context.get(
                "required_types_by_enrollment",
                {},
            )
            required_types = required_types_by_enrollment.get(document.enrollment_id)
        if required_types is None:
            required_types = get_required_course_document_types(document.enrollment)
        return document.type in required_types


class SchoolCourseDocumentSerializer(CourseDocumentSerializer):
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)

    class Meta(CourseDocumentSerializer.Meta):
        fields = CourseDocumentSerializer.Meta.fields + (
            "studentName",
            "studentEmail",
            "enrollmentUuid",
            "category",
            "courseLabel",
        )

    def get_studentName(self, document):
        return get_user_display_name(document.enrollment.user)


class SchoolCourseDocumentListResponseSerializer(serializers.Serializer):
    items = SchoolCourseDocumentSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    missingCount = serializers.IntegerField(min_value=0)
    needsCorrectionCount = serializers.IntegerField(min_value=0)
    acceptedCount = serializers.IntegerField(min_value=0)


class CourseDocumentUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=CourseDocumentStatus.values)
    documentNumber = serializers.CharField(required=False, allow_blank=True, max_length=64)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def update(self, instance, validated_data):
        new_status = validated_data.get("status", instance.status)
        instance.status = new_status
        if "documentNumber" in validated_data:
            instance.document_number = validated_data["documentNumber"].strip()
        if "note" in validated_data:
            instance.note = validated_data["note"].strip()

        reviewer = self.context["request"].user
        if new_status in (
            CourseDocumentStatus.ACCEPTED,
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        ):
            instance.verified_by = reviewer
            instance.verified_at = timezone.now()
        else:
            instance.verified_by = None
            instance.verified_at = None

        instance.save(
            update_fields=[
                "status",
                "document_number",
                "note",
                "verified_by",
                "verified_at",
                "updated_at",
            ]
        )
        sync_requirement_status_from_documents(instance.enrollment, updated_by=reviewer)
        return instance


def get_exam_display_label(exam):
    kind_label = "wewnętrzny" if exam.kind == CourseExamKind.INTERNAL else "WORD"
    type_label = "teoretyczny" if exam.type == CourseExamType.THEORY else "praktyczny"
    return f"Egzamin {kind_label} {type_label}"


def sync_requirement_status_from_exams(enrollment, *, updated_by):
    requirement_status = get_requirement_status(enrollment)
    exams = CourseExam.objects.filter(enrollment=enrollment)

    requirement_status.internal_theory_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.internal_practical_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.theory_passed_in_word = exams.filter(
        kind=CourseExamKind.STATE,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "internal_theory_exam_passed",
            "internal_practical_exam_passed",
            "theory_passed_in_word",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


class CourseExamSerializer(serializers.ModelSerializer):
    examKind = serializers.CharField(source="kind")
    examType = serializers.CharField(source="type")
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True)
    theoryPoints = serializers.IntegerField(source="theory_points", allow_null=True)
    practicePassed = serializers.BooleanField(source="practice_passed", allow_null=True)
    resultNote = serializers.CharField(source="result_note", allow_blank=True)
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)
    label = serializers.SerializerMethodField()

    class Meta:
        model = CourseExam
        fields = (
            "uuid",
            "enrollmentUuid",
            "studentName",
            "studentEmail",
            "category",
            "courseLabel",
            "examKind",
            "examType",
            "label",
            "status",
            "scheduledAt",
            "theoryPoints",
            "practicePassed",
            "resultNote",
            "createdAt",
            "updatedAt",
        )

    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    def get_studentName(self, exam):
        return get_user_display_name(exam.enrollment.user)

    def get_label(self, exam):
        return get_exam_display_label(exam)


class CourseExamListResponseSerializer(serializers.Serializer):
    items = CourseExamSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    scheduledCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    failedCount = serializers.IntegerField(min_value=0)
    upcomingCount = serializers.IntegerField(min_value=0)


class CourseExamWriteSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField(required=False)
    examKind = serializers.ChoiceField(choices=CourseExamKind.values)
    examType = serializers.ChoiceField(choices=CourseExamType.values)
    status = serializers.ChoiceField(choices=CourseExamStatus.values, default=CourseExamStatus.SCHEDULED)
    scheduledAt = serializers.DateTimeField(required=False, allow_null=True)
    theoryPoints = serializers.IntegerField(required=False, allow_null=True, min_value=0, max_value=74)
    practicePassed = serializers.BooleanField(required=False, allow_null=True)
    resultNote = serializers.CharField(required=False, allow_blank=True, max_length=1000)

    default_error_messages = {
        "enrollment_required": "Wybierz kursanta, którego dotyczy egzamin.",
        "state_only": "Kursant może samodzielnie dodać tylko termin egzaminu WORD.",
        "theory_points_only": "Punkty można uzupełnić tylko dla egzaminu teoretycznego.",
        "practice_result_only": "Wynik praktyczny można uzupełnić tylko dla egzaminu praktycznego.",
        "school_mismatch": "Ten kurs nie należy do wybranej szkoły.",
    }

    def validate(self, attrs):
        exam_type = attrs.get("examType")
        if exam_type == CourseExamType.PRACTICAL and attrs.get("theoryPoints") is not None:
            raise serializers.ValidationError({"theoryPoints": self.error_messages["theory_points_only"]})
        if exam_type == CourseExamType.THEORY and attrs.get("practicePassed") is not None:
            raise serializers.ValidationError({"practicePassed": self.error_messages["practice_result_only"]})

        status = attrs.get("status")
        if exam_type == CourseExamType.PRACTICAL and status in (CourseExamStatus.PASSED, CourseExamStatus.FAILED):
            attrs["practicePassed"] = status == CourseExamStatus.PASSED

        return attrs

    def get_enrollment(self, *, school=None, enrollment=None):
        if enrollment is not None:
            return enrollment
        enrollment_uuid = self.validated_data.get("enrollmentUuid")
        if enrollment_uuid is None:
            self.fail("enrollment_required")
        queryset = CourseEnrollment.objects.select_related("user", "school", "course_offer")
        if school is not None:
            queryset = queryset.filter(school=school)
        try:
            return queryset.get(uuid=enrollment_uuid)
        except CourseEnrollment.DoesNotExist:
            self.fail("school_mismatch")

    def save(self, *, user, school=None, enrollment=None, instance=None, allow_internal=True):
        if not allow_internal and self.validated_data["examKind"] != CourseExamKind.STATE:
            self.fail("state_only")

        enrollment = self.get_enrollment(school=school, enrollment=enrollment)
        if school is not None and enrollment.school_id != school.id:
            self.fail("school_mismatch")

        payload = {
            "enrollment": enrollment,
            "school": enrollment.school,
            "kind": self.validated_data["examKind"],
            "type": self.validated_data["examType"],
            "status": self.validated_data.get("status", CourseExamStatus.SCHEDULED),
            "scheduled_at": self.validated_data.get("scheduledAt"),
            "theory_points": self.validated_data.get("theoryPoints"),
            "practice_passed": self.validated_data.get("practicePassed"),
            "result_note": self.validated_data.get("resultNote", "").strip(),
            "updated_by": user,
        }

        if instance is None:
            payload["created_by"] = user
            exam = CourseExam.objects.create(**payload)
        else:
            for field, value in payload.items():
                setattr(instance, field, value)
            instance.save()
            exam = instance

        sync_requirement_status_from_exams(enrollment, updated_by=user)
        return exam


class CourseExamUpdateSerializer(CourseExamWriteSerializer):
    examKind = serializers.ChoiceField(choices=CourseExamKind.values, required=False)
    examType = serializers.ChoiceField(choices=CourseExamType.values, required=False)
    status = serializers.ChoiceField(choices=CourseExamStatus.values, required=False)

    def validate(self, attrs):
        instance = self.context.get("instance")
        if instance is not None:
            attrs.setdefault("examKind", instance.kind)
            attrs.setdefault("examType", instance.type)
            attrs.setdefault("status", instance.status)
            attrs.setdefault("scheduledAt", instance.scheduled_at)
            attrs.setdefault("theoryPoints", instance.theory_points)
            attrs.setdefault("practicePassed", instance.practice_passed)
            attrs.setdefault("resultNote", instance.result_note)
        return super().validate(attrs)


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


class SchoolStudentListItemSerializer(serializers.ModelSerializer):
    studentUuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    instructor = serializers.SerializerMethodField()
    totalPrice = serializers.IntegerField(source="total_price")
    progress = serializers.SerializerMethodField()
    payment = serializers.SerializerMethodField()
    lessons = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "studentUuid",
            "firstName",
            "lastName",
            "fullName",
            "email",
            "phoneNumber",
            "category",
            "courseLabel",
            "status",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "instructor",
            "totalPrice",
            "progress",
            "payment",
            "lessons",
        )

    def get_fullName(self, enrollment):
        return get_user_display_name(enrollment.user)

    def get_instructor(self, enrollment):
        return {
            "name": enrollment.instructor_name or "Instruktor nieprzypisany",
            "phone": enrollment.instructor_phone or None,
            "assigned": bool(enrollment.instructor_name),
        }

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }

    def get_payment(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return {"status": "MISSING", "amount": enrollment.total_price, "paidAt": None}

        return {
            "status": payment.status,
            "amount": payment.amount,
            "paidAt": payment.paid_at,
        }

    def get_lessons(self, enrollment):
        return {
            "scheduled": getattr(enrollment, "scheduled_lessons_count", 0),
            "completed": getattr(enrollment, "completed_lessons_count", 0),
            "cancelled": getattr(enrollment, "cancelled_lessons_count", 0),
        }


class SchoolStudentListResponseSerializer(serializers.Serializer):
    items = SchoolStudentListItemSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class SchoolStudentDetailSerializer(SchoolStudentListItemSerializer):
    documents = serializers.SerializerMethodField()
    payments = serializers.SerializerMethodField()
    recentLessons = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    schoolNotes = serializers.SerializerMethodField()

    class Meta(SchoolStudentListItemSerializer.Meta):
        fields = SchoolStudentListItemSerializer.Meta.fields + (
            "documents",
            "payments",
            "recentLessons",
            "exams",
            "schoolNotes",
        )

    def get_documents(self, enrollment):
        documents = getattr(enrollment, "prefetched_course_documents", None)
        if documents is None:
            documents = enrollment.documents.select_related("verified_by")
        return CourseDocumentSerializer(
            documents,
            many=True,
            context={"required_document_types": get_required_course_document_types(enrollment)},
        ).data

    def get_payments(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        if payment is None:
            return []
        return [
            {
                "uuid": str(payment.uuid),
                "status": payment.status,
                "amount": payment.amount,
                "provider": payment.provider,
                "providerReference": payment.provider_reference,
                "paidAt": payment.paid_at,
            }
        ]

    def get_exams(self, enrollment):
        exams = getattr(enrollment, "prefetched_course_exams", None)
        if exams is None:
            exams = enrollment.exams.select_related("enrollment", "enrollment__user").order_by(
                "scheduled_at",
                "created_at",
                "id",
            )
        return CourseExamSerializer(exams, many=True).data

    def get_schoolNotes(self, enrollment):
        try:
            requirement_status = enrollment.requirement_status
        except CourseRequirementStatus.DoesNotExist:
            return ""
        return requirement_status.notes

    def get_recentLessons(self, enrollment):
        lessons = getattr(enrollment, "prefetched_recent_lessons", None)
        if lessons is None:
            lessons = enrollment.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            ).order_by("-starts_at", "-id")[:10]

        return DrivingLessonSerializer(lessons, many=True).data


class CourseEnrollmentCreateSerializer(serializers.Serializer):
    selectedInstructorUuid = serializers.UUIDField(required=False, allow_null=True)
    selectedExtraUuids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        allow_empty=True,
    )
    acceptedTerms = serializers.BooleanField(write_only=True)
    acceptedPolicy = serializers.BooleanField(write_only=True)
    mockPaymentStatus = serializers.ChoiceField(
        choices=CoursePaymentStatus.values,
        default=CoursePaymentStatus.SUCCEEDED,
        required=False,
        write_only=True,
    )

    default_error_messages = {
        "terms_required": "Zaakceptuj regulamin i politykę zwrotów, aby zapisać się na kurs.",
        "not_eligible": "Nie możesz jeszcze rozpocząć kursu w tej kategorii.",
        "invalid_instructor": "Wybrany instruktor nie jest dostępny dla tego kursu.",
        "invalid_extras": "Wybrane dodatki nie są dostępne dla tego kursu.",
        "payment_failed": "Mockowana płatność została odrzucona.",
    }

    def validate(self, attrs):
        request = self.context["request"]
        offer = self.context["offer"]

        if not attrs.get("acceptedTerms") or not attrs.get("acceptedPolicy"):
            raise serializers.ValidationError(self.error_messages["terms_required"])

        eligibility = build_eligibility(
            offer.category,
            request.user.birth_date,
            today=timezone.localdate(),
        )
        if not eligibility["canStartCourse"]:
            raise serializers.ValidationError(self.error_messages["not_eligible"])

        selected_instructor_uuid = attrs.get("selectedInstructorUuid")
        instructor = None
        if selected_instructor_uuid:
            instructor = offer.school.instructors.filter(
                uuid=selected_instructor_uuid,
                is_active=True,
            ).first()
            if not instructor or offer.category.code not in (
                instructor.categories or []
            ):
                raise serializers.ValidationError(
                    {
                        "selectedInstructorUuid": self.error_messages[
                            "invalid_instructor"
                        ]
                    }
                )

        selected_extra_uuids = attrs.get("selectedExtraUuids") or []
        unique_extra_uuids = []
        seen_extra_uuids = set()
        for extra_uuid in selected_extra_uuids:
            extra_uuid_text = str(extra_uuid)
            if extra_uuid_text in seen_extra_uuids:
                continue
            seen_extra_uuids.add(extra_uuid_text)
            unique_extra_uuids.append(extra_uuid_text)

        extras = []
        if unique_extra_uuids:
            active_extras = offer.extras.filter(
                is_active=True,
                uuid__in=unique_extra_uuids,
            )
            extras_by_uuid = {str(extra.uuid): extra for extra in active_extras}
            extras = [extras_by_uuid.get(uuid_text) for uuid_text in unique_extra_uuids]
            if any(extra is None for extra in extras):
                raise serializers.ValidationError(
                    {"selectedExtraUuids": self.error_messages["invalid_extras"]}
                )

        attrs["instructor"] = instructor
        extras_total = sum(extra.price for extra in extras)

        attrs["extras"] = extras
        attrs["extrasTotal"] = extras_total
        attrs["selectedExtraUuids"] = unique_extra_uuids
        attrs["totalPrice"] = offer.base_price + extras_total
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        offer = self.context["offer"]
        instructor = validated_data.get("instructor")
        payment_status = validated_data.get(
            "mockPaymentStatus",
            CoursePaymentStatus.SUCCEEDED,
        )
        total_price = validated_data["totalPrice"]

        payment = CoursePayment.objects.create(
            user=request.user,
            course_offer=offer,
            amount=total_price,
            provider_reference=self._build_mock_payment_reference(),
            status=payment_status,
            failure_reason=(
                self.error_messages["payment_failed"]
                if payment_status == CoursePaymentStatus.FAILED
                else ""
            ),
            paid_at=(
                timezone.now()
                if payment_status == CoursePaymentStatus.SUCCEEDED
                else None
            ),
        )

        if payment.status == CoursePaymentStatus.FAILED:
            raise serializers.ValidationError(
                {"payment": self.error_messages["payment_failed"]}
            )

        enrollment = CourseEnrollment.objects.create(
            user=request.user,
            school=offer.school,
            course_offer=offer,
            category=offer.category.code,
            course_label=offer.display_name,
            status=CourseEnrollmentStatus.ACTIVE,
            instructor_name=instructor.name if instructor else "",
            selected_extra_uuids=validated_data.get("selectedExtraUuids", []),
            total_price=total_price,
            started_at=timezone.localdate(),
            theory_required=offer.theory_hours,
            practice_required=offer.practice_hours,
        )
        payment.enrollment = enrollment
        payment.save(update_fields=["enrollment"])
        sync_required_course_documents(enrollment)

        return enrollment

    def to_representation(self, enrollment):
        payment = getattr(enrollment, "payment", None)
        return {
            "enrollment": CourseEnrollmentSerializer(enrollment).data,
            "totalPrice": enrollment.total_price,
            "payment": {
                "status": payment.status if payment else None,
                "providerReference": payment.provider_reference if payment else "",
            },
        }

    @staticmethod
    def _build_mock_payment_reference():
        now = timezone.now().strftime("%Y%m%d%H%M%S")
        suffix = uuid.uuid4().hex[:8].upper()
        return f"MOCK-{now}-{suffix}"


class InstructorAffiliationSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    activeStudents = serializers.IntegerField(source="active_students_count")
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "name",
            "city",
            "categories",
            "activeStudents",
            "nextLessonAt",
            "permissions",
        )

    def get_permissions(self, membership):
        return [
            label
            for key, label in WORK_PERMISSION_LABELS.items()
            if membership.permissions.get(key) is True
        ]


class UserConnectionsSerializer(serializers.Serializer):
    studentCourses = CourseEnrollmentSerializer(many=True)
    instructorAffiliations = InstructorAffiliationSerializer(many=True)


class SchoolCourseExtraManagementSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(required=False)
    isActive = serializers.BooleanField(source="is_active", default=True)

    class Meta:
        model = SchoolCourseExtra
        fields = ("uuid", "name", "description", "price", "isActive")
        extra_kwargs = {
            "name": {"required": True, "allow_blank": False},
            "description": {"required": False, "allow_blank": True},
            "price": {"min_value": 0},
        }


class SchoolCourseOfferManagementSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")
    isActive = serializers.BooleanField(source="is_active")
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")
    extras = SchoolCourseExtraManagementSerializer(many=True)

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "categoryName",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
            "isActive",
            "acceptsEnrollments",
            "extras",
            "createdAt",
            "updatedAt",
        )


class SchoolCourseOfferWriteSerializer(serializers.Serializer):
    category = serializers.CharField(required=True)
    name = serializers.CharField(required=False, allow_blank=True, max_length=255)
    basePrice = serializers.IntegerField(required=False, min_value=0, default=0)
    theoryHours = serializers.IntegerField(required=False, min_value=0, max_value=255, default=30)
    practiceHours = serializers.IntegerField(required=False, min_value=0, max_value=255, default=30)
    installmentsAvailable = serializers.BooleanField(required=False, default=True)
    isActive = serializers.BooleanField(required=False, default=True)
    acceptsEnrollments = serializers.BooleanField(required=False, default=True)
    extras = SchoolCourseExtraManagementSerializer(many=True, required=False)

    def validate_category(self, value):
        category_code = value.strip().upper()
        try:
            return LicenseCategory.objects.get(code=category_code, is_active=True)
        except LicenseCategory.DoesNotExist as exc:
            raise serializers.ValidationError("Nieprawidłowa kategoria prawa jazdy.") from exc

    def validate(self, attrs):
        school = self.context["school"]
        category = attrs.get("category")
        if category is not None:
            queryset = SchoolCourseOffer.objects.filter(school=school, category=category)
            if self.instance is not None:
                queryset = queryset.exclude(pk=self.instance.pk)
            if queryset.exists():
                raise serializers.ValidationError(
                    {"category": "Oferta dla tej kategorii już istnieje."}
                )
        return attrs

    @staticmethod
    def _sync_extras(offer, extras_data):
        if extras_data is None:
            return

        seen_ids = []
        for extra_data in extras_data:
            extra_uuid = extra_data.pop("uuid", None)
            if extra_uuid:
                extra = offer.extras.filter(uuid=extra_uuid).first()
                if extra is None:
                    raise serializers.ValidationError(
                        {"extras": "Nie znaleziono dodatku kursu do edycji."}
                    )
                for field, value in extra_data.items():
                    setattr(extra, field, value)
                extra.save()
            else:
                extra = SchoolCourseExtra.objects.create(
                    course_offer=offer,
                    **extra_data,
                )
            seen_ids.append(extra.uuid)

        offer.extras.exclude(uuid__in=seen_ids).delete()

    def create(self, validated_data):
        extras_data = validated_data.pop("extras", None)
        school = self.context["school"]
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=validated_data.pop("category"),
            name=validated_data.get("name", ""),
            base_price=validated_data.get("basePrice", 0),
            theory_hours=validated_data.get("theoryHours", 30),
            practice_hours=validated_data.get("practiceHours", 30),
            installments_available=validated_data.get("installmentsAvailable", True),
            is_active=validated_data.get("isActive", True),
            accepts_enrollments=validated_data.get("acceptsEnrollments", True),
        )
        self._sync_extras(offer, extras_data)
        return offer

    def update(self, instance, validated_data):
        extras_data = validated_data.pop("extras", None)
        category = validated_data.pop("category", None)
        if category is not None:
            instance.category = category

        field_map = {
            "name": "name",
            "basePrice": "base_price",
            "theoryHours": "theory_hours",
            "practiceHours": "practice_hours",
            "installmentsAvailable": "installments_available",
            "isActive": "is_active",
            "acceptsEnrollments": "accepts_enrollments",
        }
        for input_key, model_field in field_map.items():
            if input_key in validated_data:
                setattr(instance, model_field, validated_data[input_key])

        instance.save()
        self._sync_extras(instance, extras_data)
        return instance


class PublicCourseOfferPreviewSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "category",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
        )


class PublicDrivingSchoolSearchSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    rating = serializers.FloatField()
    passRate = serializers.IntegerField(source="pass_rate")
    address = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "imageUrl",
            "rating",
            "passRate",
            "address",
            "city",
            "categories",
            "courses",
            "isRegistryVerified",
        )

    def _active_offers(self, school):
        offers = getattr(school, "prefetched_active_offers", None)
        if offers is not None:
            return offers
        return school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")

    def get_address(self, school):
        return school.address or school.street

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school), many=True
        ).data


class DrivingSchoolSearchResponseSerializer(serializers.Serializer):
    items = PublicDrivingSchoolSearchSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class PublicInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(
        source="avatar_url", allow_blank=True, allow_null=True
    )
    rating = serializers.FloatField()
    experience = serializers.IntegerField(source="experience_years")

    class Meta:
        model = SchoolInstructor
        fields = ("uuid", "name", "avatarUrl", "rating", "experience", "categories")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["avatarUrl"] = data["avatarUrl"] or None
        return data


class PublicVehicleSerializer(serializers.ModelSerializer):
    licenseCategory = serializers.CharField(source="license_category.code")

    class Meta:
        model = SchoolVehicle
        fields = ("uuid", "brand", "model", "year", "licenseCategory")


class PublicReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author_name")
    authorAvatarUrl = serializers.URLField(
        source="author_avatar_url", allow_blank=True, allow_null=True
    )
    category = serializers.CharField(source="category.code")

    class Meta:
        model = SchoolReview
        fields = (
            "uuid",
            "authorName",
            "authorAvatarUrl",
            "category",
            "rating",
            "date",
            "comment",
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["authorAvatarUrl"] = data["authorAvatarUrl"] or None
        return data


class PublicDrivingSchoolDetailSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    rating = serializers.FloatField()
    reviewCount = serializers.IntegerField(source="review_count")
    passRate = serializers.IntegerField(source="pass_rate")
    address = serializers.SerializerMethodField()
    website = serializers.SerializerMethodField()
    openingHours = serializers.CharField(source="opening_hours", allow_blank=True)
    categories = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
    vehicles = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    registryNumber = serializers.CharField(source="registry_number", allow_blank=True)
    registryAuthority = serializers.CharField(
        source="registry_authority", allow_blank=True
    )
    registryVerifiedAt = serializers.DateTimeField(
        source="registry_verified_at", allow_null=True
    )
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "imageUrl",
            "rating",
            "reviewCount",
            "passRate",
            "address",
            "city",
            "categories",
            "description",
            "phone",
            "email",
            "website",
            "openingHours",
            "instructors",
            "vehicles",
            "reviews",
            "courses",
            "registryNumber",
            "registryAuthority",
            "registryVerifiedAt",
            "isRegistryVerified",
        )

    def _active_offers(self, school):
        return school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")

    def get_address(self, school):
        return school.address or school.street

    def get_website(self, school):
        return school.website or None

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_instructors(self, school):
        instructors = school.instructors.filter(is_active=True)
        return PublicInstructorSerializer(instructors, many=True).data

    def get_vehicles(self, school):
        vehicles = school.vehicles.filter(
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
        ).select_related("license_category")
        return PublicVehicleSerializer(vehicles, many=True).data

    def get_reviews(self, school):
        reviews = school.reviews.filter(is_public=True).select_related("category")[:5]
        return PublicReviewSerializer(reviews, many=True).data

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school), many=True
        ).data


class PublicCourseExtraSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolCourseExtra
        fields = ("uuid", "name", "description", "price")


class PublicCourseInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(
        source="avatar_url", allow_blank=True, allow_null=True
    )
    rating = serializers.FloatField()

    class Meta:
        model = SchoolInstructor
        fields = ("uuid", "name", "avatarUrl", "rating", "categories")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["avatarUrl"] = data["avatarUrl"] or None
        return data


class PublicCourseOfferDetailSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="display_name")
    category = serializers.CharField(source="category.code")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    price = serializers.IntegerField(source="base_price")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    courseExtras = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
    requirements = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "theoryHours",
            "practiceHours",
            "price",
            "schoolUuid",
            "courseExtras",
            "instructors",
            "requirements",
        )

    def get_courseExtras(self, offer):
        extras = offer.extras.filter(is_active=True)
        return PublicCourseExtraSerializer(extras, many=True).data

    def get_instructors(self, offer):
        instructors = [
            instructor
            for instructor in offer.school.instructors.filter(is_active=True)
            if offer.category.code in (instructor.categories or [])
        ]
        return PublicCourseInstructorSerializer(instructors, many=True).data

    def get_requirements(self, offer):
        request = self.context.get("request")
        birth_date = (
            request.user.birth_date
            if request and request.user.is_authenticated
            else None
        )
        return build_eligibility(
            offer.category,
            birth_date,
            today=timezone.localdate(),
        )
