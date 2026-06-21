from datetime import datetime, time, timedelta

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

DAY_END_MINUTES = 24 * 60 - 1


def _time_to_minutes(value):
    return value.hour * 60 + value.minute


def _minutes_to_time(value):
    hours, minutes = divmod(value, 60)
    return time(hours, minutes)


def _minutes_to_label(value):
    hours, minutes = divmod(value, 60)
    return f"{hours:02d}:{minutes:02d}"


def _round_up_to_step(value, step):
    remainder = value % step
    if remainder == 0:
        return value
    return value + step - remainder


def _merge_ranges(ranges):
    merged = []
    for start, end in sorted(ranges):
        if end <= start:
            continue
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
            continue
        merged[-1][1] = max(merged[-1][1], end)
    return [(start, end) for start, end in merged]


def _subtract_ranges(base_ranges, blocked_ranges):
    remaining = list(base_ranges)
    for blocked_start, blocked_end in sorted(blocked_ranges):
        next_remaining = []
        for start, end in remaining:
            if blocked_end <= start or blocked_start >= end:
                next_remaining.append((start, end))
                continue
            if blocked_start > start:
                next_remaining.append((start, blocked_start))
            if blocked_end < end:
                next_remaining.append((blocked_end, end))
        remaining = next_remaining
    return [(start, end) for start, end in remaining if end > start]


def _intersect_ranges(left_ranges, right_ranges):
    intersections = []
    for left_start, left_end in left_ranges:
        for right_start, right_end in right_ranges:
            start = max(left_start, right_start)
            end = min(left_end, right_end)
            if end > start:
                intersections.append((start, end))
    return _merge_ranges(intersections)


def _availability_ranges_for_date(slots, date_value):
    weekday = date_value.weekday()
    available_ranges = []
    blocked_ranges = []

    for slot in slots:
        if slot.date is None and slot.weekday != weekday:
            continue
        if slot.date is not None and slot.date != date_value:
            continue

        time_range = (_time_to_minutes(slot.starts_at), _time_to_minutes(slot.ends_at))
        if slot.is_available:
            available_ranges.append(time_range)
        else:
            blocked_ranges.append(time_range)

    return _subtract_ranges(_merge_ranges(available_ranges), blocked_ranges)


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
            Q(enrollment__user=student_user)
            | Q(driving_hour_balance__user=student_user),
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
            (_time_to_minutes(local_start.time()), _time_to_minutes(local_end.time()))
        )
    return ranges


def _range_overlaps(start, end, ranges):
    return any(
        start < range_end and end > range_start
        for range_start, range_end in ranges
    )


def _find_available_vehicle(vehicles, vehicle_ranges_by_date, date_value, start, end):
    for vehicle in vehicles:
        blocked_ranges = vehicle_ranges_by_date.get((vehicle.id, date_value), [])
        if not _range_overlaps(start, end, blocked_ranges):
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
                _time_to_minutes(local_start.time()),
                _time_to_minutes(local_end.time()),
            )
        )
    return ranges


def _build_slot_payload(date_value, start_minutes, end_minutes):
    starts_at = timezone.make_aware(
        datetime.combine(date_value, _minutes_to_time(start_minutes))
    )
    ends_at = timezone.make_aware(
        datetime.combine(date_value, _minutes_to_time(end_minutes))
    )
    return {
        "startsAt": starts_at.isoformat(),
        "endsAt": ends_at.isoformat(),
        "startTime": _minutes_to_label(start_minutes),
        "endTime": _minutes_to_label(end_minutes),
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
    school_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=None)
    )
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
        available_ranges = _intersect_ranges(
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
        available_ranges = _subtract_ranges(available_ranges, blocked_ranges)

        slots = []
        for range_start, range_end in available_ranges:
            start = _round_up_to_step(range_start, step_minutes)
            while start + duration_minutes <= min(range_end, DAY_END_MINUTES):
                end = start + duration_minutes
                starts_at = timezone.make_aware(
                    datetime.combine(date_value, _minutes_to_time(start))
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


def _range_is_inside_available_ranges(start, end, available_ranges):
    return any(
        start >= available_start and end <= available_end
        for available_start, available_end in available_ranges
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
    vehicles = _get_active_vehicles_for_category(school, category)
    school_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=None)
    )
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
    vehicle_ranges_by_date = _build_vehicle_ranges_by_date(scheduled_vehicle_lessons)
    now = timezone.now()
    bookable_slots_by_date = {}
    for bookable_slot in bookable_slots:
        bookable_slots_by_date.setdefault(bookable_slot.date, []).append(bookable_slot)

    days = []
    for date_value in _iter_dates(date_from, date_to):
        available_ranges = _intersect_ranges(
            _availability_ranges_for_date(school_slots, date_value),
            _availability_ranges_for_date(instructor_slots, date_value),
        )
        blocked_ranges = _lesson_ranges_for_date(scheduled_lessons, date_value)
        blocked_ranges += _lesson_ranges_for_date(
            scheduled_student_lessons,
            date_value,
        )

        slots = []
        for bookable_slot in bookable_slots_by_date.get(date_value, []):
            start = _time_to_minutes(bookable_slot.starts_at)
            end = _time_to_minutes(bookable_slot.ends_at)
            if end - start != duration_minutes:
                continue
            if not _range_is_inside_available_ranges(start, end, available_ranges):
                continue
            if _range_overlaps(start, end, blocked_ranges):
                continue

            starts_at = timezone.make_aware(
                datetime.combine(date_value, _minutes_to_time(start))
            )
            vehicle = _find_available_vehicle(
                vehicles,
                vehicle_ranges_by_date,
                date_value,
                start,
                end,
            )
            if starts_at > now and vehicle is not None:
                slots.append(
                    _build_slot_payload_with_vehicle(
                        date_value,
                        start,
                        end,
                        vehicle,
                        bookable_slot=bookable_slot,
                    )
                )

        days.append(
            {
                "date": date_value.isoformat(),
                "weekday": date_value.weekday(),
                "slots": slots,
            }
        )

    return days
