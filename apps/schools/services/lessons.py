from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.licensing.models import LicenseCategory
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
)
from apps.users.services.notifications import create_user_notification

from ..permissions import has_school_permission
from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from .availability import is_lesson_within_availability


def can_complete_driving_lesson(membership, lesson):
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        has_school_permission(membership, "canTeachLessons")
        and lesson.instructor_id
        and lesson.instructor_id == membership.id
    )


def can_manage_driving_lesson(membership, lesson):
    return has_school_permission(membership, "canManageLessons")


def update_enrollment_next_lesson(enrollment):
    next_lesson = (
        enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gt=timezone.now(),
        )
        .order_by("starts_at", "id")
        .first()
    )
    enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
    enrollment.save(update_fields=["next_lesson_at", "updated_at"])


def create_lesson_notification(lesson, notification_type, title, message):
    create_user_notification(
        user=lesson.enrollment.user,
        notification_type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=f"/moje-kursy/{lesson.enrollment.uuid}",
        action_label="Zobacz kurs",
    )


def build_lesson_time_label(lesson):
    start = timezone.localtime(lesson.starts_at)
    end = timezone.localtime(lesson.ends_at)
    return f"{start:%d.%m.%Y} w godzinach {start:%H:%M}-{end:%H:%M}"


def build_lesson_conflict(field, message):
    return {
        "field": field,
        "message": message,
    }


def get_lesson_conflict_errors(
    *,
    school,
    starts_at,
    ends_at,
    enrollment,
    instructor,
    vehicle,
    excluded_lesson=None,
):
    queryset = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at__lt=ends_at,
        ends_at__gt=starts_at,
    )
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)

    errors = []
    if queryset.filter(enrollment=enrollment).exists():
        errors.append(
            build_lesson_conflict(
                "enrollmentUuid",
                "Kursant ma już zaplanowaną lekcję w tym terminie.",
            )
        )
    if instructor and queryset.filter(instructor=instructor).exists():
        errors.append(
            build_lesson_conflict(
                "instructorUuid",
                "Instruktor ma już zaplanowaną lekcję w tym terminie.",
            )
        )
    if vehicle and queryset.filter(vehicle=vehicle).exists():
        errors.append(
            build_lesson_conflict(
                "vehicleUuid",
                "Pojazd jest już zajęty w tym terminie.",
            )
        )
    return errors


def get_schedule_payload_value(data, field_name, lesson, fallback):
    if field_name in data:
        return data[field_name]
    if lesson is not None:
        return fallback(lesson)
    return None


def resolve_scheduled_lesson_payload(membership, data, lesson=None):
    school = membership.school
    enrollment_uuid = get_schedule_payload_value(
        data,
        "enrollmentUuid",
        lesson,
        lambda item: item.enrollment.uuid,
    )
    instructor_uuid = get_schedule_payload_value(
        data,
        "instructorUuid",
        lesson,
        lambda item: item.instructor.user.uuid if item.instructor_id else None,
    )
    vehicle_uuid = get_schedule_payload_value(
        data,
        "vehicleUuid",
        lesson,
        lambda item: item.vehicle.uuid if item.vehicle_id else None,
    )
    category_code = get_schedule_payload_value(
        data,
        "category",
        lesson,
        lambda item: item.category.code,
    )
    starts_at = get_schedule_payload_value(
        data,
        "startsAt",
        lesson,
        lambda item: item.starts_at,
    )
    ends_at = get_schedule_payload_value(
        data,
        "endsAt",
        lesson,
        lambda item: item.ends_at,
    )
    practice_units = get_schedule_payload_value(
        data,
        "practiceUnits",
        lesson,
        lambda item: item.practice_units,
    )

    missing_fields = [
        label
        for label, value in (
            ("enrollmentUuid", enrollment_uuid),
            ("instructorUuid", instructor_uuid),
            ("vehicleUuid", vehicle_uuid),
            ("category", category_code),
            ("startsAt", starts_at),
            ("endsAt", ends_at),
        )
        if value in (None, "")
    ]
    if missing_fields:
        raise ValidationError({"fields": f"Brak wymaganych pól: {', '.join(missing_fields)}."})

    if ends_at <= starts_at:
        raise ValidationError("Godzina zakończenia musi być późniejsza niż rozpoczęcia.")
    if starts_at <= timezone.now():
        raise ValidationError("Lekcję można zaplanować wyłącznie w przyszłości.")

    enrollment = get_object_or_404(
        CourseEnrollment.objects.select_related("user", "school"),
        school=school,
        uuid=enrollment_uuid,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    category = get_object_or_404(LicenseCategory, code=category_code, is_active=True)
    if enrollment.category != category.code:
        raise ValidationError("Kategoria lekcji musi być zgodna z kategorią kursu.")

    instructor = get_object_or_404(
        SchoolStaffMembership.objects.select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        is_active=True,
    )
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError("Wybrany pracownik nie ma uprawnień instruktora.")
    if category.code not in instructor.categories:
        raise ValidationError(
            {
                "conflicts": [
                    build_lesson_conflict(
                        "instructorUuid",
                        "Instruktor nie prowadzi lekcji dla wybranej kategorii.",
                    )
                ]
            }
        )

    vehicle = get_object_or_404(
        SchoolVehicle.objects.select_related("license_category"),
        school=school,
        uuid=vehicle_uuid,
        is_active=True,
        status=SchoolVehicleStatus.ACTIVE,
    )
    if vehicle.license_category_id != category.id:
        raise ValidationError(
            {
                "conflicts": [
                    build_lesson_conflict(
                        "vehicleUuid",
                        "Pojazd musi obsługiwać kategorię wybranej lekcji.",
                    )
                ]
            }
        )

    if not is_lesson_within_availability(school, None, starts_at, ends_at):
        raise ValidationError("Termin lekcji jest poza dostępnością szkoły.")
    if not is_lesson_within_availability(school, instructor, starts_at, ends_at):
        raise ValidationError("Termin lekcji jest poza dostępnością instruktora.")

    conflict_errors = get_lesson_conflict_errors(
        school=school,
        starts_at=starts_at,
        ends_at=ends_at,
        enrollment=enrollment,
        instructor=instructor,
        vehicle=vehicle,
        excluded_lesson=lesson,
    )
    if conflict_errors:
        raise ValidationError({"conflicts": conflict_errors})

    return {
        "enrollment": enrollment,
        "school": school,
        "instructor": instructor,
        "vehicle": vehicle,
        "category": category,
        "starts_at": starts_at,
        "ends_at": ends_at,
        "practice_units": practice_units or 1,
    }


def build_lesson_serializer_context(membership):
    return {
        "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
            membership,
            lesson,
        ),
        "can_manage_lesson": lambda lesson: can_manage_driving_lesson(
            membership,
            lesson,
        ),
    }
