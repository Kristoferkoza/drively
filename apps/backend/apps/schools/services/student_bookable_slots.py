from datetime import datetime
from types import SimpleNamespace

from django.utils import timezone

from ..date_windows import iter_dates
from ..models import (
    InstructorBookableLessonSlot,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.vehicles import exclude_vehicles_with_expired_documents
from .availability_slot_fields import (
    availability_ranges_for_date,
    get_instructor_availability_slots,
)
from .lesson_slots import (
    build_slot_payload,
    get_scheduled_instructor_lessons,
    get_scheduled_lessons_for_vehicles,
    get_scheduled_student_lessons,
    lesson_ranges_for_date,
)
from .time_ranges import (
    minutes_to_time,
    range_is_inside_ranges,
    range_overlaps,
    time_to_minutes,
)


def get_active_bookable_lesson_slots(school, instructor, date_from, date_to):
    return list(
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            date__gte=date_from,
            date__lte=date_to,
            is_active=True,
        ).order_by("date", "starts_at", "id")
    )


def _get_active_vehicles_for_category(school, category):
    # a vehicle whose inspection or OC insurance has already
    # lapsed never shows up in this preview, so it cannot promise a slot the
    # actual booking (which applies the same exclusion) then has to break.
    return list(
        exclude_vehicles_with_expired_documents(
            SchoolVehicle.objects.filter(
                school=school,
                license_category=category,
                is_active=True,
                status=SchoolVehicleStatus.ACTIVE,
            )
        )
        .select_related("license_category")
        .order_by("brand", "model", "id")
    )


def _build_vehicle_ranges_by_date(lessons):
    ranges = {}
    for lesson in lessons:
        local_start = timezone.localtime(lesson.starts_at)
        local_end = timezone.localtime(lesson.ends_at)
        if local_start.date() != local_end.date():
            continue

        key = (lesson.vehicle_id, local_start.date())
        ranges.setdefault(key, []).append(
            (time_to_minutes(local_start.time()), time_to_minutes(local_end.time()))
        )
    return ranges


def _find_available_vehicle(vehicles, vehicle_ranges_by_date, date_value, start, end):
    for vehicle in vehicles:
        blocked_ranges = vehicle_ranges_by_date.get((vehicle.id, date_value), [])
        if not range_overlaps(start, end, blocked_ranges):
            return vehicle
    return None


def _build_slot_payload_with_vehicle(
    date_value,
    start_minutes,
    end_minutes,
    vehicle,
    *,
    bookable_slot=None,
):
    payload = {
        **build_slot_payload(date_value, start_minutes, end_minutes),
        "vehicleUuid": str(vehicle.uuid),
        "vehicleName": get_vehicle_display_name(vehicle),
    }
    if bookable_slot is not None:
        payload["bookableSlotUuid"] = str(bookable_slot.uuid)
    return payload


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
    instructor_slots = get_instructor_availability_slots(school, instructor)
    bookable_slots = get_active_bookable_lesson_slots(
        school,
        instructor,
        date_from,
        date_to,
    )
    scheduled_lessons = get_scheduled_instructor_lessons(
        school,
        instructor,
        date_from,
        date_to,
    )
    scheduled_student_lessons = get_scheduled_student_lessons(
        school,
        student_user,
        date_from,
        date_to,
    )
    scheduled_vehicle_lessons = get_scheduled_lessons_for_vehicles(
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
    blocked_ranges = lesson_ranges_for_date(context.scheduled_lessons, date_value)
    blocked_ranges += lesson_ranges_for_date(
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
