from datetime import datetime
from types import SimpleNamespace

from django.utils import timezone

from ..date_windows import iter_dates
from ..models import (
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from .availability_slot_fields import availability_ranges_for_date
from .lesson_slots import (
    _build_slot_payload_with_vehicle,
    _build_vehicle_ranges_by_date,
    _find_available_vehicle,
    _get_active_vehicles_for_category,
    _get_scheduled_instructor_lessons,
    _get_scheduled_lessons_for_vehicles,
    _get_scheduled_student_lessons,
    _lesson_ranges_for_date,
)
from .time_ranges import (
    minutes_to_time,
    range_is_inside_ranges,
    range_overlaps,
    time_to_minutes,
)


def _get_active_bookable_lesson_slots(school, instructor, date_from, date_to):
    return list(
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            date__gte=date_from,
            date__lte=date_to,
            is_active=True,
        ).order_by("date", "starts_at", "id")
    )


def resolve_student_bookable_slot_context(
    *,
    school,
    instructor,
    category,
    student_user,
    date_from,
    date_to,
):
    """Loads every input needed to resolve student-bookable lesson slots.

    The booking list and the calendar range resolve the same rows, so the loading lives here rather than twice.
    """
    vehicles = _get_active_vehicles_for_category(school, category)
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    bookable_slots = _get_active_bookable_lesson_slots(
        school,
        instructor,
        date_from,
        date_to,
    )
    scheduled_lessons = _get_scheduled_instructor_lessons(
        school,
        instructor,
        date_from,
        date_to,
    )
    scheduled_student_lessons = _get_scheduled_student_lessons(
        school,
        student_user,
        date_from,
        date_to,
    )
    scheduled_vehicle_lessons = _get_scheduled_lessons_for_vehicles(
        school,
        vehicles,
        date_from,
        date_to,
    )
    bookable_slots_by_date = {}
    for bookable_slot in bookable_slots:
        bookable_slots_by_date.setdefault(bookable_slot.date, []).append(bookable_slot)

    return SimpleNamespace(
        vehicles=vehicles,
        instructor_slots=instructor_slots,
        scheduled_lessons=scheduled_lessons,
        scheduled_student_lessons=scheduled_student_lessons,
        vehicle_ranges_by_date=_build_vehicle_ranges_by_date(scheduled_vehicle_lessons),
        bookable_slots_by_date=bookable_slots_by_date,
    )


def iter_student_bookable_slots_for_date(
    context,
    date_value,
    *,
    now,
    duration_minutes=None,
):
    """Yields `(bookable_slot, start_minutes, end_minutes, vehicle)` for one day.

    Offered only when it fits availability, collides with nobody, starts in the future and has a free vehicle; `duration_minutes=None` returns every prepared slot.
    """
    available_ranges = availability_ranges_for_date(
        context.instructor_slots,
        date_value,
    )
    blocked_ranges = _lesson_ranges_for_date(context.scheduled_lessons, date_value)
    blocked_ranges += _lesson_ranges_for_date(
        context.scheduled_student_lessons,
        date_value,
    )

    for bookable_slot in context.bookable_slots_by_date.get(date_value, []):
        start = time_to_minutes(bookable_slot.starts_at)
        end = time_to_minutes(bookable_slot.ends_at)
        if duration_minutes is not None and end - start != duration_minutes:
            continue
        if not range_is_inside_ranges(start, end, available_ranges):
            continue
        if range_overlaps(start, end, blocked_ranges):
            continue
        starts_at = timezone.make_aware(datetime.combine(date_value, minutes_to_time(start)))
        if starts_at <= now:
            continue
        vehicle = _find_available_vehicle(
            context.vehicles,
            context.vehicle_ranges_by_date,
            date_value,
            start,
            end,
        )
        if vehicle is None:
            continue
        yield bookable_slot, start, end, vehicle


def build_student_course_lesson_slot_days(
    *,
    school,
    instructor,
    category,
    student_user,
    date_from,
    date_to,
    duration_minutes,
    step_minutes,
):
    context = resolve_student_bookable_slot_context(
        school=school,
        instructor=instructor,
        category=category,
        student_user=student_user,
        date_from=date_from,
        date_to=date_to,
    )
    now = timezone.now()

    days = []
    for date_value in iter_dates(date_from, date_to):
        slots = [
            _build_slot_payload_with_vehicle(
                date_value,
                start,
                end,
                vehicle,
                bookable_slot=bookable_slot,
            )
            for bookable_slot, start, end, vehicle in iter_student_bookable_slots_for_date(
                context,
                date_value,
                now=now,
                duration_minutes=duration_minutes,
            )
        ]

        days.append(
            {
                "date": date_value.isoformat(),
                "weekday": date_value.weekday(),
                "slots": slots,
            }
        )

    return days
