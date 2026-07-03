"""Student-initiated changes (cancel / reschedule) of existing course lessons.

Both operations are self-service marketplace actions guarded by the school's
`cancellation_policy_hours` window and always release the originally booked
bookable slot back to the pool when it still lies in the future.
"""

from datetime import datetime, timedelta
from types import SimpleNamespace

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.users.models import UserNotificationType

from ..models import DrivingLesson, DrivingLessonStatus, SchoolStaffMembership
from ..presenters.users import get_user_display_name
from .lessons import (
    build_lesson_time_label,
    create_lesson_notification,
    create_staff_lesson_notification,
    resolve_scheduled_lesson_payload,
    update_enrollment_next_lesson,
)
from .student_lesson_booking import (
    _get_student_booking_slot,
    _get_student_booking_vehicle,
    get_course_assigned_instructor,
    get_course_category,
    get_user_active_course_or_404,
)

DEFAULT_STUDENT_CANCELLATION_REASON = "Odwołana przez kursanta."
STUDENT_RESCHEDULE_CANCELLATION_REASON = "Przełożona przez kursanta na inny termin."


def _get_student_lesson_for_update(enrollment, lesson_uuid):
    return get_object_or_404(
        DrivingLesson.objects.select_for_update(of=("self",)).select_related(
            "school",
            "category",
            "instructor",
            "instructor__user",
            "booked_slot",
        ),
        uuid=lesson_uuid,
        enrollment=enrollment,
    )


def ensure_student_lesson_change_allowed(lesson):
    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError("Możesz zmienić tylko zaplanowaną jazdę.")
    policy_hours = lesson.school.cancellation_policy_hours
    if timezone.now() + timedelta(hours=policy_hours) > lesson.starts_at:
        raise ValidationError(
            f"Zmiany terminu jazdy są możliwe najpóźniej {policy_hours} h "
            "przed jej startem. Skontaktuj się ze szkołą."
        )


def _reactivate_booked_slot(lesson):
    slot = lesson.booked_slot
    if slot is None or slot.is_active:
        return
    slot_starts_at = timezone.make_aware(datetime.combine(slot.date, slot.starts_at))
    if slot_starts_at <= timezone.now():
        return
    slot.is_active = True
    slot.save(update_fields=["is_active", "updated_at"])


def _cancel_lesson_as_student(lesson, *, student_user, reason):
    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = reason
    lesson.cancelled_by = student_user
    lesson.cancelled_at = timezone.now()
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "updated_at",
        ]
    )
    _reactivate_booked_slot(lesson)


@transaction.atomic
def cancel_student_course_lesson(*, student_user, course_uuid, lesson_uuid, reason=""):
    enrollment = get_user_active_course_or_404(
        student_user,
        course_uuid,
        for_update=True,
    )
    lesson = _get_student_lesson_for_update(enrollment, lesson_uuid)
    ensure_student_lesson_change_allowed(lesson)

    _cancel_lesson_as_student(
        lesson,
        student_user=student_user,
        reason=reason.strip() or DEFAULT_STUDENT_CANCELLATION_REASON,
    )
    update_enrollment_next_lesson(enrollment)
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Odwołano jazdę",
        (
            f"Twoja jazda w {lesson.school.name} zaplanowana "
            f"na {build_lesson_time_label(lesson)} została odwołana."
        ),
    )
    create_staff_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Kursant odwołał jazdę",
        (
            f"{get_user_display_name(student_user)} odwołał jazdę zaplanowaną "
            f"na {build_lesson_time_label(lesson)}. "
            f"Powód: {lesson.cancellation_reason}"
        ),
    )
    return lesson


@transaction.atomic
def reschedule_student_course_lesson(*, student_user, course_uuid, lesson_uuid, data):
    enrollment = get_user_active_course_or_404(
        student_user,
        course_uuid,
        for_update=True,
    )
    instructor = get_course_assigned_instructor(enrollment)
    category = get_course_category(enrollment)

    # Ten sam porzadek lockow co przy rezerwacji, zeby dwie operacje na tym
    # samym instruktorze/slocie rozstrzygaly sie deterministycznie.
    SchoolStaffMembership.objects.select_for_update(of=("self",)).get(pk=instructor.pk)

    lesson = _get_student_lesson_for_update(enrollment, lesson_uuid)
    ensure_student_lesson_change_allowed(lesson)

    slot, starts_at, ends_at = _get_student_booking_slot(
        school=enrollment.school,
        instructor=instructor,
        slot_uuid=data["bookableSlotUuid"],
    )

    old_time_label = build_lesson_time_label(lesson)

    # Najpierw anuluj stara lekcje: zwolnione godziny praktyki i pojazd musza
    # liczyc sie na korzysc nowej rezerwacji w tej samej transakcji.
    _cancel_lesson_as_student(
        lesson,
        student_user=student_user,
        reason=STUDENT_RESCHEDULE_CANCELLATION_REASON,
    )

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
            "startLocation": lesson.start_location,
            "startLocationNote": lesson.start_location_note,
        },
    )
    new_lesson = DrivingLesson.objects.create(
        **payload,
        booked_slot=slot,
        rescheduled_from=lesson,
    )
    slot.is_active = False
    slot.save(update_fields=["is_active", "updated_at"])
    update_enrollment_next_lesson(enrollment)
    create_lesson_notification(
        new_lesson,
        UserNotificationType.LESSON_RESCHEDULED,
        "Zmieniono termin jazdy",
        (
            f"Twoja jazda w {new_lesson.school.name} została przełożona "
            f"na {build_lesson_time_label(new_lesson)}."
        ),
    )
    create_staff_lesson_notification(
        new_lesson,
        UserNotificationType.LESSON_RESCHEDULED,
        "Kursant przełożył jazdę",
        (
            f"{get_user_display_name(student_user)} przełożył jazdę "
            f"z {old_time_label} na {build_lesson_time_label(new_lesson)}."
        ),
    )
    return new_lesson
