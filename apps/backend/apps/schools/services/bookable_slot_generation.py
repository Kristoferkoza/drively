from datetime import datetime

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..date_windows import iter_dates
from ..models import InstructorAvailabilitySlot
from ..permissions import has_any_school_permission
from ..slot_rules import (  # re-exported: this module is the public door to slot generation
    SLOT_DURATION_CHOICES as SLOT_GENERATION_DURATIONS,
    SLOT_GENERATION_MAX_RANGE_DAYS,
)
from .availability_conflicts import lessons_named_to
from .availability_slot_fields import availability_ranges_for_date
from .bookable_slot_diagnostics import (
    _availability_block_payloads_for_date,
    _build_preview_diagnostics,
    _build_range_payload,
    _existing_slot_block_payloads_for_date,
    _lesson_block_payloads_for_date,
)
from .lesson_slots import (
    _get_scheduled_instructor_lessons,
    _lesson_ranges_for_date,
)
from .student_bookable_slots import _get_active_bookable_lesson_slots
from .teaching_instructors import CALENDAR_VIEW_OTHERS_PERMISSION_KEYS
from .time_ranges import (
    minutes_to_time,
    range_overlaps,
    subtract_ranges,
    time_to_minutes,
)


def _lesson_ranges_by_date(lessons, date_from, date_to):
    ranges_by_date = {}
    for date_value in iter_dates(date_from, date_to):
        ranges_by_date[date_value] = _lesson_ranges_for_date(lessons, date_value)
    return ranges_by_date


def _slot_range(slot):
    return (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))


def _slot_ranges_by_date(slots):
    ranges_by_date = {}
    for slot in slots:
        ranges_by_date.setdefault(slot.date, []).append(_slot_range(slot))
    return ranges_by_date


def _is_exactly_composable(total_minutes):
    if total_minutes == 0:
        return True
    if total_minutes < min(SLOT_GENERATION_DURATIONS):
        return False
    reachable = {0}
    while True:
        next_reachable = set(reachable)
        for value in reachable:
            for duration in SLOT_GENERATION_DURATIONS:
                candidate = value + duration
                if candidate == total_minutes:
                    return True
                if candidate < total_minutes:
                    next_reachable.add(candidate)
        if next_reachable == reachable:
            return False
        reachable = next_reachable


def _pick_next_duration(remaining_minutes, preferred_duration_minutes):
    if preferred_duration_minutes <= remaining_minutes and _is_exactly_composable(
        remaining_minutes - preferred_duration_minutes
    ):
        return preferred_duration_minutes

    for duration in sorted(SLOT_GENERATION_DURATIONS, reverse=True):
        if duration <= remaining_minutes and _is_exactly_composable(remaining_minutes - duration):
            return duration
    return None


def _split_range_into_generated_slots(range_start, range_end, preferred_duration_minutes):
    slots = []
    current = range_start
    while current < range_end:
        duration = _pick_next_duration(range_end - current, preferred_duration_minutes)
        if duration is None:
            break
        slots.append((current, current + duration))
        current += duration
    return slots


def _build_generated_slot_payload(start_minutes, end_minutes):
    return _build_range_payload(start_minutes, end_minutes)


def _slot_starts_in_future(slot, now):
    starts_at = timezone.make_aware(datetime.combine(slot.date, slot.starts_at))
    return starts_at > now


def _get_deletable_existing_slot_uuids(existing_slots, lesson_ranges_by_date, now):
    slot_uuids = []
    for slot in existing_slots:
        if not _slot_starts_in_future(slot, now):
            continue
        if range_overlaps(
            *_slot_range(slot),
            lesson_ranges_by_date.get(slot.date, []),
        ):
            continue
        slot_uuids.append(str(slot.uuid))
    return slot_uuids


def _validate_generation_date_range(date_from, date_to):
    if date_to < date_from:
        raise ValidationError(
            {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."},
            code="date_to_before_date_from",
        )
    if (date_to - date_from).days + 1 > SLOT_GENERATION_MAX_RANGE_DAYS:
        raise ValidationError(
            {"dateTo": "Wybierz zakres generowania nie dłuższy niż 31 dni."},
            code="date_range_too_long",
        )


def generate_instructor_bookable_slot_preview(
    *,
    school,
    instructor,
    viewer,
    date_from,
    date_to,
    preferred_duration_minutes,
    replace_existing_free_slots=False,
    now=None,
):
    if preferred_duration_minutes not in SLOT_GENERATION_DURATIONS:
        raise ValidationError(
            {
                "preferredDurationMinutes": (
                    "Wybierz preferowaną długość slotu: 60, 90 albo 120 minut."
                )
            },
            code="invalid_slot_duration",
        )

    _validate_generation_date_range(date_from, date_to)

    now = now or timezone.now()
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    existing_slots = _get_active_bookable_lesson_slots(school, instructor, date_from, date_to)
    scheduled_lessons = _get_scheduled_instructor_lessons(
        school,
        instructor,
        date_from,
        date_to,
        select_related=("category", "driving_hour_balance__user", "enrollment__user", "vehicle"),
    )
    # The slot key alone does not open a colleague's calendar, so neither does its preview.
    may_view_calendar = instructor.id == viewer.id or has_any_school_permission(
        viewer, CALENDAR_VIEW_OTHERS_PERMISSION_KEYS
    )
    named_lessons = lessons_named_to(scheduled_lessons, viewer) if may_view_calendar else set()
    lesson_ranges_by_date = _lesson_ranges_by_date(scheduled_lessons, date_from, date_to)
    existing_slot_ranges_by_date = _slot_ranges_by_date(existing_slots)
    existing_slot_uuids_to_delete = (
        _get_deletable_existing_slot_uuids(existing_slots, lesson_ranges_by_date, now)
        if replace_existing_free_slots
        else []
    )

    days = []
    for date_value in iter_dates(date_from, date_to):
        availability_ranges = availability_ranges_for_date(
            instructor_slots,
            date_value,
        )
        lesson_ranges = lesson_ranges_by_date.get(date_value, [])
        existing_slot_ranges = existing_slot_ranges_by_date.get(date_value, [])
        blocked_ranges = lesson_ranges
        if not replace_existing_free_slots:
            blocked_ranges = [*blocked_ranges, *existing_slot_ranges]
        remaining_ranges = subtract_ranges(availability_ranges, blocked_ranges)
        existing_slots_to_delete = [
            slot
            for slot in existing_slots
            if slot.date == date_value and str(slot.uuid) in existing_slot_uuids_to_delete
        ]

        slots = []
        for range_start, range_end in remaining_ranges:
            for start_minutes, end_minutes in _split_range_into_generated_slots(
                range_start,
                range_end,
                preferred_duration_minutes,
            ):
                starts_at = timezone.make_aware(
                    datetime.combine(date_value, minutes_to_time(start_minutes))
                )
                if starts_at <= now:
                    continue
                slots.append(_build_generated_slot_payload(start_minutes, end_minutes))

        days.append(
            {
                "date": date_value.isoformat(),
                "weekday": date_value.weekday(),
                "slots": slots,
                "diagnostics": _build_preview_diagnostics(
                    date_value=date_value,
                    slots=slots,
                    availability_ranges=availability_ranges,
                    remaining_ranges=remaining_ranges,
                    existing_slots_to_delete=existing_slots_to_delete,
                    blocked_ranges=[
                        *_availability_block_payloads_for_date(
                            instructor_slots,
                            date_value,
                        ),
                        *_lesson_block_payloads_for_date(
                            scheduled_lessons,
                            date_value,
                            named_lessons,
                        ),
                        *_existing_slot_block_payloads_for_date(
                            existing_slots,
                            date_value,
                            replace_existing_free_slots=replace_existing_free_slots,
                            existing_slot_uuids_to_delete=existing_slot_uuids_to_delete,
                        ),
                    ],
                    now=now,
                ),
            }
        )

    return {
        "instructorUuid": str(instructor.user.uuid),
        "dateFrom": date_from.isoformat(),
        "dateTo": date_to.isoformat(),
        "preferredDurationMinutes": preferred_duration_minutes,
        "replaceExistingFreeSlots": replace_existing_free_slots,
        "existingSlotUuidsToDelete": existing_slot_uuids_to_delete,
        "days": days,
    }
