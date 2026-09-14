"""Student-initiated cancel and reschedule of existing course lessons.

Reschedule only outside the school's `cancellation_policy_hours` window; cancel works up to the start, forfeiting the hours inside it, and both release a future slot back to the pool.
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


def _ensure_lesson_is_scheduled(lesson):
    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError(
            "Możesz zmienić tylko zaplanowaną jazdę.", code="lesson_not_scheduled"
        )


def is_lesson_inside_policy_window(lesson, now=None):
    policy_hours = lesson.school.cancellation_policy_hours
    return (now or timezone.now()) + timedelta(hours=policy_hours) > lesson.starts_at


def describe_student_lesson_changes(lesson, now=None):
    """What the learner may still do with this lesson, decided here and carried on the event.

    Three clients counting hours on their own disagreed exactly on the boundary; the calendar
    now carries this answer and the clients only read it.
    """

    now = now or timezone.now()
    scheduled = lesson.status == DrivingLessonStatus.SCHEDULED
    inside_window = is_lesson_inside_policy_window(lesson, now=now)
    return {
        "canReschedule": scheduled and not inside_window,
        "canCancel": scheduled and now < lesson.starts_at,
        "cancellationCost": "hours_forfeited" if inside_window else "free",
    }


def ensure_student_lesson_change_allowed(lesson):
    _ensure_lesson_is_scheduled(lesson)
    if is_lesson_inside_policy_window(lesson):
        policy_hours = lesson.school.cancellation_policy_hours
        raise ValidationError(
            f"Zmiany terminu jazdy są możliwe najpóźniej {policy_hours} h "
            "przed jej startem. Skontaktuj się ze szkołą.",
            code="inside_policy_window",
        )


def ensure_student_lesson_cancel_allowed(lesson):
    # Late cancellation is allowed (so the instructor is not left waiting for
    # nothing), but only up to the lesson start; after the start the school decides.
    _ensure_lesson_is_scheduled(lesson)
    if timezone.now() >= lesson.starts_at:
        raise ValidationError(
            "Nie możesz odwołać jazdy, która już się rozpoczęła. Skontaktuj się ze szkołą.",
            code="lesson_already_started",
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


def _cancel_lesson_as_student(lesson, *, student_user, reason, hours_forfeited=False):
    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = reason
    lesson.cancelled_by = student_user
    lesson.cancelled_at = timezone.now()
    lesson.hours_forfeited = hours_forfeited
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "hours_forfeited",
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
    ensure_student_lesson_cancel_allowed(lesson)
    hours_forfeited = is_lesson_inside_policy_window(lesson)

    _cancel_lesson_as_student(
        lesson,
        student_user=student_user,
        reason=reason.strip() or DEFAULT_STUDENT_CANCELLATION_REASON,
        hours_forfeited=hours_forfeited,
    )
    update_enrollment_next_lesson(enrollment)
    student_forfeit_note = (
        " Odwołanie nastąpiło po wymaganym wyprzedzeniu, więc godziny jazdy "
        "przepadają zgodnie z polityką szkoły."
        if hours_forfeited
        else ""
    )
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Odwołano jazdę",
        (
            f"Twoja jazda w {lesson.school.name} zaplanowana "
            f"na {build_lesson_time_label(lesson)} została odwołana."
            f"{student_forfeit_note}"
        ),
    )
    staff_forfeit_note = (
        " Odwołanie po terminie polityki - godziny jazdy przepadają." if hours_forfeited else ""
    )
    create_staff_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Kursant odwołał jazdę",
        (
            f"{get_user_display_name(student_user)} odwołał jazdę zaplanowaną "
            f"na {build_lesson_time_label(lesson)}. "
            f"Powód: {lesson.cancellation_reason}"
            f"{staff_forfeit_note}"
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

    # The same lock order as in booking, so that two operations on the same
    # instructor/slot are resolved deterministically.
    SchoolStaffMembership.objects.select_for_update(of=("self",)).get(pk=instructor.pk)

    lesson = _get_student_lesson_for_update(enrollment, lesson_uuid)
    ensure_student_lesson_change_allowed(lesson)

    slot, starts_at, ends_at = _get_student_booking_slot(
        school=enrollment.school,
        instructor=instructor,
        slot_uuid=data["bookableSlotUuid"],
    )

    old_time_label = build_lesson_time_label(lesson)

    # Cancel the old lesson first: the released practice hours and the vehicle
    # must count in favour of the new booking within the same transaction.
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
