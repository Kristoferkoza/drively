from datetime import datetime, time, timedelta
from types import SimpleNamespace

from django.db.models import Q
from django.utils import timezone

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import (
    intersect_ranges,
    merge_ranges,
    minutes_to_label,
    minutes_to_time,
    range_is_inside_ranges,
    range_overlaps,
    round_up_to_step,
    subtract_ranges,
    time_to_minutes,
)

DAY_END_MINUTES = 24 * 60 - 1


def _availability_ranges_for_date(slots, date_value):
    weekday = date_value.weekday()
    available_ranges = []
    blocked_ranges = []

    for slot in slots:
        if slot.date is None and slot.weekday != weekday:
            continue
        if slot.date is not None and slot.date != date_value:
            continue

        time_range = (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        if slot.is_available:
            available_ranges.append(time_range)
        else:
            blocked_ranges.append(time_range)

    return subtract_ranges(merge_ranges(available_ranges), blocked_ranges)


def _local_day_bounds(date_value):
    day_start = timezone.make_aware(datetime.combine(date_value, time.min))
    day_end = timezone.make_aware(datetime.combine(date_value, time.max))
    return day_start, day_end


def _get_scheduled_instructor_lessons(school, instructor, date_from, date_to):
    period_start, _ = _local_day_bounds(date_from)
    _, period_end = _local_day_bounds(date_to)
    return list(
        DrivingLesson.objects.filter(
            school=school,
            instructor=instructor,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
            starts_at__lt=period_end,
            ends_at__gt=period_start,
        ).order_by("starts_at", "id")
    )


def _get_scheduled_student_lessons(school, student_user, date_from, date_to):
    if student_user is None:
        return []

    period_start, _ = _local_day_bounds(date_from)
    _, period_end = _local_day_bounds(date_to)
    return list(
        DrivingLesson.objects.filter(
            Q(enrollment__user=student_user) | Q(driving_hour_balance__user=student_user),
            school=school,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
            starts_at__lt=period_end,
            ends_at__gt=period_start,
        ).order_by("starts_at", "id")
    )


def _get_active_vehicles_for_category(school, category):
    return list(
        SchoolVehicle.objects.filter(
            school=school,
            license_category=category,
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
        )
        .select_related("license_category")
        .order_by("brand", "model", "id")
    )


def _get_scheduled_lessons_for_vehicles(school, vehicles, date_from, date_to):
    if not vehicles:
        return []

    period_start, _ = _local_day_bounds(date_from)
    _, period_end = _local_day_bounds(date_to)
    return list(
        DrivingLesson.objects.filter(
            school=school,
            vehicle__in=vehicles,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
            starts_at__lt=period_end,
            ends_at__gt=period_start,
        )
        .select_related("vehicle")
        .order_by("starts_at", "id")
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
        **_build_slot_payload(date_value, start_minutes, end_minutes),
        "vehicleUuid": str(vehicle.uuid),
        "vehicleName": f"{vehicle.brand} {vehicle.model}",
    }
    if bookable_slot is not None:
        payload["bookableSlotUuid"] = str(bookable_slot.uuid)
    return payload


def _get_scheduled_vehicle_lessons(school, vehicle, date_from, date_to):
    if vehicle is None:
        return []

    period_start, _ = _local_day_bounds(date_from)
    _, period_end = _local_day_bounds(date_to)
    return list(
        DrivingLesson.objects.filter(
            school=school,
            vehicle=vehicle,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
            starts_at__lt=period_end,
            ends_at__gt=period_start,
        ).order_by("starts_at", "id")
    )


def _lesson_ranges_for_date(lessons, date_value):
    ranges = []
    for lesson in lessons:
        local_start = timezone.localtime(lesson.starts_at)
        local_end = timezone.localtime(lesson.ends_at)
        if local_start.date() != date_value or local_end.date() != date_value:
            continue
        ranges.append(
            (
                time_to_minutes(local_start.time()),
                time_to_minutes(local_end.time()),
            )
        )
    return ranges


def _build_slot_payload(date_value, start_minutes, end_minutes):
    starts_at = timezone.make_aware(datetime.combine(date_value, minutes_to_time(start_minutes)))
    ends_at = timezone.make_aware(datetime.combine(date_value, minutes_to_time(end_minutes)))
    return {
        "startsAt": starts_at.isoformat(),
        "endsAt": ends_at.isoformat(),
        "startTime": minutes_to_label(start_minutes),
        "endTime": minutes_to_label(end_minutes),
    }


def _iter_dates(date_from, date_to):
    current = date_from
    while current <= date_to:
        yield current
        current += timedelta(days=1)


def build_instructor_lesson_slot_days(
    *,
    school,
    instructor,
    date_from,
    date_to,
    duration_minutes,
    step_minutes,
    vehicle=None,
    student_user=None,
):
    school_slots = list(InstructorAvailabilitySlot.objects.filter(school=school, instructor=None))
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    scheduled_lessons = _get_scheduled_instructor_lessons(
        school,
        instructor,
        date_from,
        date_to,
    )
    scheduled_vehicle_lessons = _get_scheduled_vehicle_lessons(
        school,
        vehicle,
        date_from,
        date_to,
    )
    scheduled_student_lessons = _get_scheduled_student_lessons(
        school,
        student_user,
        date_from,
        date_to,
    )
    now = timezone.now()

    days = []
    for date_value in _iter_dates(date_from, date_to):
        available_ranges = intersect_ranges(
            _availability_ranges_for_date(school_slots, date_value),
            _availability_ranges_for_date(instructor_slots, date_value),
        )
        blocked_ranges = _lesson_ranges_for_date(scheduled_lessons, date_value)
        blocked_ranges += _lesson_ranges_for_date(
            scheduled_vehicle_lessons,
            date_value,
        )
        blocked_ranges += _lesson_ranges_for_date(
            scheduled_student_lessons,
            date_value,
        )
        available_ranges = subtract_ranges(available_ranges, blocked_ranges)

        slots = []
        for range_start, range_end in available_ranges:
            start = round_up_to_step(range_start, step_minutes)
            while start + duration_minutes <= min(range_end, DAY_END_MINUTES):
                end = start + duration_minutes
                starts_at = timezone.make_aware(
                    datetime.combine(date_value, minutes_to_time(start))
                )
                if starts_at > now:
                    slots.append(_build_slot_payload(date_value, start, end))
                start += step_minutes

        days.append(
            {
                "date": date_value.isoformat(),
                "weekday": date_value.weekday(),
                "slots": slots,
            }
        )

    return days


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

    The student booking list and the student calendar range both materialize the
    same `InstructorBookableLessonSlot` rows against the same availability,
    instructor/student conflict and vehicle constraints. Centralizing the loading
    here keeps both flows on one source of truth instead of duplicating queries.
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

    A slot is offered only when it still fits the current instructor
    availability, does not collide with the instructor's or the learner's active
    lessons, starts in the future and has a free vehicle for the course category.
    `duration_minutes=None` returns slots of any length, which the calendar uses
    to show every prepared slot regardless of the selected booking duration.
    """
    available_ranges = _availability_ranges_for_date(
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
    for date_value in _iter_dates(date_from, date_to):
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
