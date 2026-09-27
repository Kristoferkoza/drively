from datetime import datetime

from django.db.models import Q
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ..date_windows import iter_dates
from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.vehicles import exclude_vehicles_with_expired_documents
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import (
    merge_ranges,
    minutes_to_label,
    minutes_to_time,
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


def _get_scheduled_instructor_lessons(school, instructor, date_from, date_to, select_related=()):
    period_start, _ = get_local_day_bounds(date_from)
    _, period_end = get_local_day_bounds(date_to)
    lessons = DrivingLesson.objects.filter(
        school=school,
        instructor=instructor,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__lt=period_end,
        ends_at__gt=period_start,
    )
    # An empty select_related() follows every foreign key, so it is applied only when named.
    if select_related:
        lessons = lessons.select_related(*select_related)
    return list(lessons.order_by("starts_at", "id"))


def _get_scheduled_student_lessons(school, student_user, date_from, date_to):
    if student_user is None:
        return []

    period_start, _ = get_local_day_bounds(date_from)
    _, period_end = get_local_day_bounds(date_to)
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


def _get_scheduled_lessons_for_vehicles(school, vehicles, date_from, date_to):
    if not vehicles:
        return []

    period_start, _ = get_local_day_bounds(date_from)
    _, period_end = get_local_day_bounds(date_to)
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
        "vehicleName": get_vehicle_display_name(vehicle),
    }
    if bookable_slot is not None:
        payload["bookableSlotUuid"] = str(bookable_slot.uuid)
    return payload


def _get_scheduled_vehicle_lessons(school, vehicle, date_from, date_to):
    if vehicle is None:
        return []
    return _get_scheduled_lessons_for_vehicles(school, [vehicle], date_from, date_to)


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
    for date_value in iter_dates(date_from, date_to):
        available_ranges = _availability_ranges_for_date(instructor_slots, date_value)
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
