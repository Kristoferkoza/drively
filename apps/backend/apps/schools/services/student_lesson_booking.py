from datetime import datetime
from types import SimpleNamespace

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.db_scope import set_current_user
from apps.licensing.models import LicenseCategory
from apps.users.models import UserNotificationType

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLesson,
    InstructorBookableLessonSlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..presenters.users import get_user_display_name
from ..selectors.vehicles import exclude_vehicles_with_expired_documents
from .lesson_conflicts import build_lesson_time_label
from .lesson_scheduling import resolve_scheduled_lesson_payload
from .lessons import (
    create_lesson_notification,
    create_staff_lesson_notification,
    get_student_response_lesson_statuses,
    update_enrollment_next_lesson,
)


def get_user_active_course_or_404(user, course_uuid, *, for_update=False):
    # Row level security is told whose courses these are before the first read,
    # per entry point because the suite reaches these views through
    # force_authenticate, which skips the authentication class entirely.
    set_current_user(user.pk)
    queryset = CourseEnrollment.objects.select_related(
        "school",
        "assigned_instructor",
        "assigned_instructor__user",
    )
    if for_update:
        queryset = queryset.select_for_update(of=("self",))
    return get_object_or_404(
        queryset,
        user=user,
        uuid=course_uuid,
        status=CourseEnrollmentStatus.ACTIVE,
    )


def get_course_assigned_instructor_or_none(enrollment):
    if (
        enrollment.assigned_instructor_id
        and enrollment.assigned_instructor.status == SchoolStaffMembershipStatus.ACTIVE
    ):
        return enrollment.assigned_instructor
    return None


def get_course_assigned_instructor(enrollment):
    instructor = get_course_assigned_instructor_or_none(enrollment)
    if instructor is None:
        raise ValidationError(
            "Szkoła musi najpierw przypisać instruktora, zanim zarezerwujesz jazdę.",
            code="instructor_not_assigned",
        )
    return instructor


def get_course_category(enrollment):
    return get_object_or_404(
        LicenseCategory,
        code=enrollment.category,
        is_active=True,
    )


def _get_student_booking_vehicle(
    *,
    school,
    category,
    starts_at,
    ends_at,
):
    # This flow assigns a vehicle without offering a picker, so a lapsed
    # inspection is excluded the same way an already-busy vehicle is.
    vehicles = exclude_vehicles_with_expired_documents(
        SchoolVehicle.objects.select_for_update(of=("self",)).filter(
            school=school,
            license_category=category,
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
        )
    )

    for vehicle in vehicles.order_by("brand", "model", "id"):
        conflict_exists = DrivingLesson.objects.filter(
            school=school,
            vehicle=vehicle,
            status__in=get_student_response_lesson_statuses(),
            starts_at__lt=ends_at,
            ends_at__gt=starts_at,
        ).exists()
        if not conflict_exists:
            return vehicle

    raise ValidationError(
        {
            "vehicleUuid": "Brak wolnego pojazdu dla wybranego terminu.",
        },
        code="no_vehicle_available",
    )


def _get_student_booking_slot(*, school, instructor, slot_uuid):
    slot = (
        InstructorBookableLessonSlot.objects.select_for_update(of=("self",))
        .filter(
            school=school,
            instructor=instructor,
            uuid=slot_uuid,
            is_active=True,
        )
        .first()
    )
    if slot is None:
        raise ValidationError(
            {
                "bookableSlotUuid": ("Ten termin nie jest już dostępny. Wybierz inny slot."),
            },
            code="slot_no_longer_available",
        )

    starts_at = timezone.make_aware(datetime.combine(slot.date, slot.starts_at))
    ends_at = timezone.make_aware(datetime.combine(slot.date, slot.ends_at))
    if starts_at <= timezone.now():
        raise ValidationError(
            {
                "bookableSlotUuid": ("Ten termin już się rozpoczął. Wybierz inny slot."),
            },
            code="slot_already_started",
        )
    return slot, starts_at, ends_at


def _book_student_slot(
    *,
    enrollment,
    instructor,
    category,
    slot,
    starts_at,
    ends_at,
    start_location,
    start_location_note,
    rescheduled_from=None,
):
    vehicle = _get_student_booking_vehicle(
        school=enrollment.school,
        category=category,
        starts_at=starts_at,
        ends_at=ends_at,
    )
    payload = resolve_scheduled_lesson_payload(
        SimpleNamespace(school=enrollment.school),
        {
            "enrollmentUuid": enrollment.uuid,
            "instructorUuid": instructor.user.uuid,
            "vehicleUuid": vehicle.uuid,
            "category": enrollment.category,
            "startsAt": starts_at,
            "endsAt": ends_at,
            "startLocation": start_location,
            "startLocationNote": start_location_note,
        },
    )
    lesson = DrivingLesson.objects.create(
        **payload, booked_slot=slot, rescheduled_from=rescheduled_from
    )
    slot.is_active = False
    slot.save(update_fields=["is_active", "updated_at"])
    update_enrollment_next_lesson(enrollment)
    return lesson


@transaction.atomic
def reserve_student_course_lesson(*, student_user, course_uuid, data):
    enrollment = get_user_active_course_or_404(
        student_user,
        course_uuid,
        for_update=True,
    )
    instructor = get_course_assigned_instructor(enrollment)
    category = get_course_category(enrollment)

    # Row locks make the final availability/conflict validation deterministic
    # when two users try to reserve the same instructor or vehicle slot.
    SchoolStaffMembership.objects.select_for_update(of=("self",)).get(pk=instructor.pk)
    slot, starts_at, ends_at = _get_student_booking_slot(
        school=enrollment.school,
        instructor=instructor,
        slot_uuid=data["bookableSlotUuid"],
    )
    lesson = _book_student_slot(
        enrollment=enrollment,
        instructor=instructor,
        category=category,
        slot=slot,
        starts_at=starts_at,
        ends_at=ends_at,
        start_location=data.get("startLocation", ""),
        start_location_note=data.get("startLocationNote", ""),
    )
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CONFIRMED,
        "Zarezerwowano jazdę",
        (
            f"Twoja jazda w {lesson.school.name} została zarezerwowana "
            f"na {build_lesson_time_label(lesson)}."
        ),
    )
    create_staff_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CONFIRMED,
        "Kursant zarezerwował jazdę",
        (
            f"{get_user_display_name(student_user)} zarezerwował jazdę "
            f"na {build_lesson_time_label(lesson)}."
        ),
    )
    return lesson
