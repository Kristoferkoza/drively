from rest_framework.exceptions import ValidationError

from ..models import InstructorAvailabilitySlot
from ..presenters.dates import format_availability_time
from .availability_conflicts import (
    _build_conflict_windows_for_validated_data,
    _format_lesson_conflict,
    _format_lesson_preview,
    get_availability_conflicting_lessons,
    lessons_named_to,
)
from .availability_slot_fields import (
    _slot_date,
    _slot_ends_at,
    _slot_is_available,
    _slot_starts_at,
    _slot_weekday,
    build_proposed_availability_slots,
    validate_availability_slot_overlaps,
)
from .time_ranges import minutes_to_label, subtract_range, time_to_minutes


def _format_range(start, end):
    return {
        "from": minutes_to_label(start),
        "to": minutes_to_label(end),
    }


def build_extra_availability_overlap_previews(proposed_slots, validated_data):
    date_exceptions = validated_data.get("dateExceptions", [])
    weekly_available_slots = [
        slot for slot in proposed_slots if _slot_date(slot) is None and _slot_is_available(slot)
    ]
    previews = []

    for exception in date_exceptions:
        if not exception["is_available"]:
            continue

        requested_start = time_to_minutes(exception["starts_at"])
        requested_end = time_to_minutes(exception["ends_at"])
        overlapping_slots = []
        overlapping_ranges = []
        for weekly_slot in weekly_available_slots:
            if _slot_weekday(weekly_slot) != exception["date"].weekday():
                continue
            weekly_start = time_to_minutes(_slot_starts_at(weekly_slot))
            weekly_end = time_to_minutes(_slot_ends_at(weekly_slot))
            overlap_start = max(requested_start, weekly_start)
            overlap_end = min(requested_end, weekly_end)
            if overlap_start >= overlap_end:
                continue
            overlapping_slots.append(weekly_slot)
            overlapping_ranges.append((overlap_start, overlap_end))

        if not overlapping_ranges:
            continue

        suggested_ranges = subtract_range(
            (requested_start, requested_end),
            overlapping_ranges,
        )
        previews.append(
            {
                "date": exception["date"].isoformat(),
                "requestedRange": _format_range(requested_start, requested_end),
                "overlappingWeeklyRanges": [
                    {
                        "from": format_availability_time(_slot_starts_at(slot)),
                        "to": format_availability_time(_slot_ends_at(slot)),
                    }
                    for slot in overlapping_slots
                ],
                "suggestedRanges": [_format_range(start, end) for start, end in suggested_ranges],
                "isFullyCovered": not suggested_ranges,
            }
        )

    return previews


def _get_current_availability_slots(school, instructor):
    return list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        )
    )


def build_availability_change_preview(
    school, instructor, validated_data, *, viewer_membership=None, serialize_lesson=None
):
    proposed_slots = build_proposed_availability_slots(school, instructor, validated_data)
    validate_availability_slot_overlaps(proposed_slots)
    conflict_windows = _build_conflict_windows_for_validated_data(
        school,
        instructor,
        validated_data,
    )
    conflicting_lessons = get_availability_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        previous_slots=_get_current_availability_slots(school, instructor),
    )
    named = lessons_named_to(conflicting_lessons, viewer_membership)
    lesson_payloads = [
        _format_lesson_preview(
            lesson,
            named=lesson.pk in named,
            lesson_payload=(
                serialize_lesson(lesson) if serialize_lesson and lesson.pk in named else None
            ),
        )
        for lesson in conflicting_lessons
    ]
    return {
        "conflictingLessons": lesson_payloads,
        "conflictingLessonsCount": len(lesson_payloads),
        "hasLessonConflicts": bool(lesson_payloads),
        "extraAvailabilityOverlaps": build_extra_availability_overlap_previews(
            proposed_slots,
            validated_data,
        ),
    }


def _reject_conflicting_lessons(
    school, instructor, proposed_slots, conflict_windows, viewer_membership
):
    conflicting_lessons = get_availability_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        previous_slots=_get_current_availability_slots(school, instructor),
    )
    if not conflicting_lessons:
        return
    named = lessons_named_to(conflicting_lessons[:3], viewer_membership)
    examples = [
        _format_lesson_conflict(lesson, named=lesson.pk in named)
        for lesson in conflicting_lessons[:3]
    ]
    extra_count = len(conflicting_lessons) - len(examples)
    suffix = f" oraz {extra_count} kolejne" if extra_count > 0 else ""
    raise ValidationError(
        {
            "conflicts": [
                "Zmiana dostępności koliduje z zaplanowanymi lekcjami: "
                f"{', '.join(examples)}{suffix}. Najpierw przełóż albo odwołaj te lekcje."
            ]
        },
        code="availability_conflicts_with_lessons",
    )


def validate_availability_change_conflicts(
    school, instructor, validated_data, *, viewer_membership=None
):
    proposed_slots = build_proposed_availability_slots(school, instructor, validated_data)
    validate_availability_slot_overlaps(proposed_slots)
    conflict_windows = _build_conflict_windows_for_validated_data(
        school,
        instructor,
        validated_data,
    )
    _reject_conflicting_lessons(
        school, instructor, proposed_slots, conflict_windows, viewer_membership
    )
