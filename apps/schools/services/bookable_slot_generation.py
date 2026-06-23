from datetime import datetime, timedelta

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from .lesson_slots import (
    _availability_ranges_for_date,
    _lesson_ranges_for_date,
    _local_day_bounds,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import (
    merge_ranges,
    minutes_to_label,
    minutes_to_time,
    range_overlaps,
    subtract_ranges,
    time_to_minutes,
)

SLOT_GENERATION_DURATIONS = (60, 90, 120)
SLOT_GENERATION_MAX_RANGE_DAYS = 31

SLOT_GENERATION_WARNING_NO_AVAILABILITY = "no_availability"
SLOT_GENERATION_WARNING_FULLY_BLOCKED = "fully_blocked"
SLOT_GENERATION_WARNING_PAST_DAY = "past_day"
SLOT_GENERATION_WARNING_TOO_SHORT_REMAINING_RANGE = "too_short_remaining_range"

SLOT_GENERATION_BLOCK_SOURCE_INSTRUCTOR_UNAVAILABILITY = "instructor_unavailability"
SLOT_GENERATION_BLOCK_SOURCE_SCHEDULED_LESSON = "scheduled_lesson"
SLOT_GENERATION_BLOCK_SOURCE_EXISTING_BOOKABLE_SLOT = "existing_bookable_slot"
SLOT_GENERATION_BLOCK_SOURCE_CHOICES = (
    SLOT_GENERATION_BLOCK_SOURCE_INSTRUCTOR_UNAVAILABILITY,
    SLOT_GENERATION_BLOCK_SOURCE_SCHEDULED_LESSON,
    SLOT_GENERATION_BLOCK_SOURCE_EXISTING_BOOKABLE_SLOT,
)


def _build_warning(code, message):
    return {"code": code, "message": message}


def _iter_dates(date_from, date_to):
    current = date_from
    while current <= date_to:
        yield current
        current += timedelta(days=1)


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


def _get_active_bookable_slots(school, instructor, date_from, date_to):
    return list(
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            date__gte=date_from,
            date__lte=date_to,
            is_active=True,
        ).order_by("date", "starts_at", "id")
    )


def _lesson_ranges_by_date(lessons, date_from, date_to):
    ranges_by_date = {}
    for date_value in _iter_dates(date_from, date_to):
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
    if (
        preferred_duration_minutes <= remaining_minutes
        and _is_exactly_composable(remaining_minutes - preferred_duration_minutes)
    ):
        return preferred_duration_minutes

    for duration in sorted(SLOT_GENERATION_DURATIONS, reverse=True):
        if duration <= remaining_minutes and _is_exactly_composable(
            remaining_minutes - duration
        ):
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


def _build_range_payload(start_minutes, end_minutes):
    return {
        "startTime": minutes_to_label(start_minutes),
        "endTime": minutes_to_label(end_minutes),
        "durationMinutes": end_minutes - start_minutes,
    }


def _build_generated_slot_payload(start_minutes, end_minutes):
    return _build_range_payload(start_minutes, end_minutes)


def _build_blocked_range_payload(
    start_minutes,
    end_minutes,
    *,
    source,
    source_label,
    label,
):
    return {
        **_build_range_payload(start_minutes, end_minutes),
        "source": source,
        "sourceLabel": source_label,
        "label": label,
    }


def _slot_matches_date(slot, date_value):
    if slot.date is None and slot.weekday != date_value.weekday():
        return False
    if slot.date is not None and slot.date != date_value:
        return False
    return True


def _unavailable_ranges_for_date(slots, date_value):
    return merge_ranges(
        (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        for slot in slots
        if _slot_matches_date(slot, date_value) and not slot.is_available
    )


def _build_preview_diagnostics(
    *,
    date_value,
    slots,
    availability_ranges,
    remaining_ranges,
    unavailable_ranges,
    lesson_ranges,
    existing_slot_ranges,
    existing_slot_ranges_to_delete,
    replace_existing_free_slots,
    now,
):
    blocked_ranges = [
        _build_blocked_range_payload(
            start,
            end,
            source=SLOT_GENERATION_BLOCK_SOURCE_INSTRUCTOR_UNAVAILABILITY,
            source_label="Niedostępność",
            label="Niedostępność instruktora",
        )
        for start, end in unavailable_ranges
    ]
    blocked_ranges.extend(
        _build_blocked_range_payload(
            start,
            end,
            source=SLOT_GENERATION_BLOCK_SOURCE_SCHEDULED_LESSON,
            source_label="Lekcja",
            label="Zaplanowana lekcja",
        )
        for start, end in lesson_ranges
    )

    if not replace_existing_free_slots:
        blocked_ranges.extend(
            _build_blocked_range_payload(
                start,
                end,
                source=SLOT_GENERATION_BLOCK_SOURCE_EXISTING_BOOKABLE_SLOT,
                source_label="Istniejący slot",
                label="Istniejący wolny slot",
            )
            for start, end in existing_slot_ranges
        )

    warnings = []
    if not availability_ranges:
        message = "Brak dostępności instruktora w tym dniu."
        warnings.append(
            _build_warning(SLOT_GENERATION_WARNING_NO_AVAILABILITY, message)
        )
    elif not remaining_ranges:
        message = "Dostępność instruktora jest w całości zajęta przez blokady."
        warnings.append(
            _build_warning(SLOT_GENERATION_WARNING_FULLY_BLOCKED, message)
        )
    elif not slots:
        day_end = timezone.make_aware(
            datetime.combine(date_value, datetime.max.time())
        )
        if day_end <= now:
            message = "Ten dzień jest już w przeszłości."
            warnings.append(_build_warning(SLOT_GENERATION_WARNING_PAST_DAY, message))
        else:
            message = (
                "Pozostałe zakresy są za krótkie albo nie dają się pociąć "
                "na sloty 60, 90 lub 120 minut."
            )
            warnings.append(
                _build_warning(
                    SLOT_GENERATION_WARNING_TOO_SHORT_REMAINING_RANGE,
                    message,
                )
            )
    else:
        message = "Generator znalazł propozycje dla tego dnia."

    return {
        "message": message,
        "warnings": warnings,
        "availabilityRanges": [
            _build_range_payload(start, end) for start, end in availability_ranges
        ],
        "remainingRanges": [
            _build_range_payload(start, end) for start, end in remaining_ranges
        ],
        "replacementRanges": [
            _build_range_payload(start, end)
            for start, end in existing_slot_ranges_to_delete
        ],
        "blockedRanges": sorted(
            blocked_ranges,
            key=lambda item: (item["startTime"], item["endTime"], item["source"]),
        ),
    }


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
            {"dateTo": "Data końcowa nie może być wcześniejsza niż data początkowa."}
        )
    if (date_to - date_from).days + 1 > SLOT_GENERATION_MAX_RANGE_DAYS:
        raise ValidationError(
            {"dateTo": "Wybierz zakres generowania nie dłuższy niż 31 dni."}
        )


def generate_instructor_bookable_slot_preview(
    *,
    school,
    instructor,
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
            }
        )

    _validate_generation_date_range(date_from, date_to)

    now = now or timezone.now()
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    existing_slots = _get_active_bookable_slots(school, instructor, date_from, date_to)
    scheduled_lessons = _get_scheduled_instructor_lessons(
        school,
        instructor,
        date_from,
        date_to,
    )
    lesson_ranges_by_date = _lesson_ranges_by_date(scheduled_lessons, date_from, date_to)
    existing_slot_ranges_by_date = _slot_ranges_by_date(existing_slots)
    existing_slot_uuids_to_delete = (
        _get_deletable_existing_slot_uuids(existing_slots, lesson_ranges_by_date, now)
        if replace_existing_free_slots
        else []
    )

    days = []
    for date_value in _iter_dates(date_from, date_to):
        availability_ranges = _availability_ranges_for_date(
            instructor_slots,
            date_value,
        )
        lesson_ranges = lesson_ranges_by_date.get(date_value, [])
        existing_slot_ranges = existing_slot_ranges_by_date.get(date_value, [])
        blocked_ranges = lesson_ranges
        if not replace_existing_free_slots:
            blocked_ranges = [*blocked_ranges, *existing_slot_ranges]
        remaining_ranges = subtract_ranges(availability_ranges, blocked_ranges)
        existing_slot_ranges_to_delete = [
            _slot_range(slot)
            for slot in existing_slots
            if slot.date == date_value
            and str(slot.uuid) in existing_slot_uuids_to_delete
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
                    unavailable_ranges=_unavailable_ranges_for_date(
                        instructor_slots,
                        date_value,
                    ),
                    lesson_ranges=lesson_ranges,
                    existing_slot_ranges=existing_slot_ranges,
                    existing_slot_ranges_to_delete=existing_slot_ranges_to_delete,
                    replace_existing_free_slots=replace_existing_free_slots,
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
