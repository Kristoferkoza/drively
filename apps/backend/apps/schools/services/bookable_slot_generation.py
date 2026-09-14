from datetime import datetime

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.day_bounds import get_local_day_bounds

from ..date_windows import iter_dates
from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from ..slot_rules import (  # re-exported: this module is the public door to slot generation
    SLOT_DURATION_CHOICES as SLOT_GENERATION_DURATIONS,
    SLOT_GENERATION_MAX_RANGE_DAYS,
)
from .lesson_slots import (
    _availability_ranges_for_date,
    _lesson_ranges_for_date,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import (
    minutes_to_label,
    minutes_to_time,
    range_overlaps,
    subtract_ranges,
    time_to_minutes,
)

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


def _get_scheduled_instructor_lessons(school, instructor, date_from, date_to):
    period_start, _ = get_local_day_bounds(date_from)
    _, period_end = get_local_day_bounds(date_to)
    return list(
        DrivingLesson.objects.filter(
            school=school,
            instructor=instructor,
            status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
            starts_at__lt=period_end,
            ends_at__gt=period_start,
        )
        .select_related(
            "category",
            "driving_hour_balance__user",
            "enrollment__user",
            "vehicle",
        )
        .order_by("starts_at", "id")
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
    description,
):
    return {
        **_build_range_payload(start_minutes, end_minutes),
        "source": source,
        "sourceLabel": source_label,
        "label": label,
        "description": description,
    }


def _slot_matches_date(slot, date_value):
    if slot.date is None and slot.weekday != date_value.weekday():
        return False
    if slot.date is not None and slot.date != date_value:
        return False
    return True


def _get_user_label(user):
    if user is None:
        return "Nieznany kursant"

    full_name = user.get_full_name().strip()
    if full_name:
        return full_name
    if user.email:
        return user.email
    return "Nieznany kursant"


def _build_lesson_block_label(lesson):
    student = _get_user_label(lesson.get_student())
    return f"Lekcja: {student}"


def _build_lesson_block_description(lesson):
    details = [lesson.get_topic_display(), f"kategoria {lesson.category.code}"]

    if lesson.vehicle_id:
        details.append(f"pojazd {lesson.vehicle}")

    return " · ".join(details)


def _build_unavailability_block_label(slot):
    note = slot.note.strip()
    if note:
        return f"Niedostępność: {note}"
    return "Niedostępność instruktora"


def _build_unavailability_block_description(slot):
    if slot.date is not None:
        return "Jednorazowa niedostępność instruktora."
    return "Cykliczna niedostępność instruktora."


def _build_existing_slot_block_label(slot):
    note = slot.note.strip()
    if note:
        return f"Istniejący wolny slot: {note}"
    return "Istniejący wolny slot"


def _build_existing_slot_block_description():
    return "Blokuje generator, bo tryb zastępowania wolnych slotów jest wyłączony."


def _build_replacement_slot_label(slot):
    note = slot.note.strip()
    if note:
        return f"Wolny slot: {note}"
    return "Wolny slot"


def _build_replacement_slot_description():
    return (
        "Zostanie usunięty przy zapisie, bo jest aktywny, zaczyna się "
        "w przyszłości i nie koliduje z zaplanowaną lekcją."
    )


def _build_replacement_slot_payload(slot):
    return {
        **_build_range_payload(
            time_to_minutes(slot.starts_at),
            time_to_minutes(slot.ends_at),
        ),
        "uuid": str(slot.uuid),
        "label": _build_replacement_slot_label(slot),
        "description": _build_replacement_slot_description(),
    }


def _availability_block_payloads_for_date(slots, date_value):
    return [
        _build_blocked_range_payload(
            time_to_minutes(slot.starts_at),
            time_to_minutes(slot.ends_at),
            source=SLOT_GENERATION_BLOCK_SOURCE_INSTRUCTOR_UNAVAILABILITY,
            source_label="Niedostępność",
            label=_build_unavailability_block_label(slot),
            description=_build_unavailability_block_description(slot),
        )
        for slot in slots
        if _slot_matches_date(slot, date_value) and not slot.is_available
    ]


def _lesson_block_payloads_for_date(lessons, date_value):
    payloads = []
    for lesson in lessons:
        local_start = timezone.localtime(lesson.starts_at)
        local_end = timezone.localtime(lesson.ends_at)
        if local_start.date() != date_value or local_end.date() != date_value:
            continue

        payloads.append(
            _build_blocked_range_payload(
                time_to_minutes(local_start.time()),
                time_to_minutes(local_end.time()),
                source=SLOT_GENERATION_BLOCK_SOURCE_SCHEDULED_LESSON,
                source_label="Lekcja",
                label=_build_lesson_block_label(lesson),
                description=_build_lesson_block_description(lesson),
            )
        )
    return payloads


def _existing_slot_block_payloads_for_date(
    slots,
    date_value,
    *,
    replace_existing_free_slots,
    existing_slot_uuids_to_delete,
):
    if replace_existing_free_slots:
        return []

    deleted_uuid_set = set(existing_slot_uuids_to_delete)

    return [
        _build_blocked_range_payload(
            time_to_minutes(slot.starts_at),
            time_to_minutes(slot.ends_at),
            source=SLOT_GENERATION_BLOCK_SOURCE_EXISTING_BOOKABLE_SLOT,
            source_label="Istniejący slot",
            label=_build_existing_slot_block_label(slot),
            description=_build_existing_slot_block_description(),
        )
        for slot in slots
        if slot.date == date_value and str(slot.uuid) not in deleted_uuid_set
    ]


def _build_preview_diagnostics(
    *,
    date_value,
    slots,
    availability_ranges,
    remaining_ranges,
    existing_slots_to_delete,
    blocked_ranges,
    now,
):
    warnings = []
    message = ""
    if not availability_ranges:
        message = "Brak dostępności instruktora w tym dniu."
        warnings.append(_build_warning(SLOT_GENERATION_WARNING_NO_AVAILABILITY, message))
    elif not remaining_ranges:
        message = "Dostępność instruktora jest w całości zajęta przez blokady."
        warnings.append(_build_warning(SLOT_GENERATION_WARNING_FULLY_BLOCKED, message))
    elif not slots:
        day_end = timezone.make_aware(datetime.combine(date_value, datetime.max.time()))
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
        "remainingRanges": [_build_range_payload(start, end) for start, end in remaining_ranges],
        "replacementRanges": [
            _build_replacement_slot_payload(slot) for slot in existing_slots_to_delete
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
    for date_value in iter_dates(date_from, date_to):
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
