from datetime import datetime

from django.utils import timezone

from .availability_conflicts import OUT_OF_REACH_STUDENT_NAME
from .time_ranges import (
    minutes_to_label,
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


def _build_range_payload(start_minutes, end_minutes):
    return {
        "startTime": minutes_to_label(start_minutes),
        "endTime": minutes_to_label(end_minutes),
        "durationMinutes": end_minutes - start_minutes,
    }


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
        return f"Istniejący wolny termin: {note}"
    return "Istniejący wolny termin"


def _build_existing_slot_block_description():
    return "Blokuje generator, bo zastępowanie wolnych terminów jest wyłączone."


def _build_replacement_slot_label(slot):
    note = slot.note.strip()
    if note:
        return f"Wolny termin: {note}"
    return "Wolny termin"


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


def _lesson_block_payloads_for_date(lessons, date_value, named):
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
                label=(
                    _build_lesson_block_label(lesson)
                    if lesson.pk in named
                    else f"Lekcja: {OUT_OF_REACH_STUDENT_NAME}"
                ),
                description=(
                    _build_lesson_block_description(lesson)
                    if lesson.pk in named
                    else "Termin zajęty przez zaplanowaną lekcję."
                ),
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
            source_label="Istniejący wolny termin",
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
                "na jazdy po 60, 90 lub 120 minut."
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


def _slot_matches_date(slot, date_value):
    if slot.date is None and slot.weekday != date_value.weekday():
        return False
    return slot.date is None or slot.date == date_value
