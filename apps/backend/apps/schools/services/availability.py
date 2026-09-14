from dataclasses import dataclass
from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import DrivingLesson, InstructorAvailabilitySlot
from ..presenters.dates import format_availability_time
from ..presenters.users import get_user_display_name
from ..selectors.lessons import apply_instructor_lesson_scope
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import minutes_to_label, subtract_range, time_to_minutes


def normalize_local_time(value):
    return timezone.localtime(value).time().replace(second=0, microsecond=0)


def _slot_date(slot):
    return slot.get("date") if isinstance(slot, dict) else slot.date


def _slot_weekday(slot):
    return slot.get("weekday") if isinstance(slot, dict) else slot.weekday


def _slot_starts_at(slot):
    return slot.get("starts_at") if isinstance(slot, dict) else slot.starts_at


def _slot_ends_at(slot):
    return slot.get("ends_at") if isinstance(slot, dict) else slot.ends_at


def _slot_is_available(slot):
    return slot.get("is_available") if isinstance(slot, dict) else slot.is_available


def _slot_uuid(slot):
    return slot.get("uuid") if isinstance(slot, dict) else slot.uuid


def _slot_scope(slot):
    date_value = _slot_date(slot)
    if date_value is not None:
        return "dateExceptions", date_value
    return "weeklyAvailability", _slot_weekday(slot)


def _format_availability_overlap_message(field):
    if field == "weeklyAvailability":
        return "Zakresy tygodniowej dostępności nie mogą na siebie nachodzić."
    return "Zakresy wyjątków dostępności nie mogą na siebie nachodzić."


def validate_availability_slot_overlaps(slots):
    grouped_slots = {}
    for slot in slots:
        field, scope_value = _slot_scope(slot)
        grouped_slots.setdefault((field, scope_value), []).append(slot)

    for (field, _scope_value), group in grouped_slots.items():
        ordered_slots = sorted(group, key=_slot_starts_at)
        previous_slot = None
        for slot in ordered_slots:
            if previous_slot is not None and _slot_starts_at(slot) < _slot_ends_at(previous_slot):
                raise ValidationError(
                    {field: [_format_availability_overlap_message(field)]},
                    code="availability_overlap",
                )
            previous_slot = slot


def _slot_overlaps_range(slot, slot_date, start_time, end_time):
    return (
        _slot_date(slot) == slot_date
        and _slot_starts_at(slot) < end_time
        and _slot_ends_at(slot) > start_time
    )


def _slot_contains_range(slot, slot_date, start_time, end_time):
    return (
        _slot_date(slot) == slot_date
        and _slot_starts_at(slot) <= start_time
        and _slot_ends_at(slot) >= end_time
    )


def _weekly_slot_contains_range(slot, weekday, start_time, end_time):
    return (
        _slot_date(slot) is None
        and _slot_weekday(slot) == weekday
        and _slot_starts_at(slot) <= start_time
        and _slot_ends_at(slot) >= end_time
    )


def is_lesson_within_availability_slots(slots, starts_at, ends_at):
    local_start = timezone.localtime(starts_at)
    local_end = timezone.localtime(ends_at)
    if local_start.date() != local_end.date():
        return False

    lesson_date = local_start.date()
    start_time = normalize_local_time(starts_at)
    end_time = normalize_local_time(ends_at)

    if any(
        not _slot_is_available(slot)
        and _slot_overlaps_range(slot, lesson_date, start_time, end_time)
        for slot in slots
    ):
        return False

    if any(
        _slot_is_available(slot) and _slot_contains_range(slot, lesson_date, start_time, end_time)
        for slot in slots
    ):
        return True

    return any(
        _slot_is_available(slot)
        and _weekly_slot_contains_range(
            slot,
            local_start.weekday(),
            start_time,
            end_time,
        )
        for slot in slots
    )


def is_lesson_within_availability(school, instructor, starts_at, ends_at):
    slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )
    return is_lesson_within_availability_slots(slots, starts_at, ends_at)


@dataclass(frozen=True)
class ResolvedAvailabilitySegment:
    """One decided (available/unavailable) time range on a single calendar day.

    `slot` is the raw record that decided the segment, and what the calendar shows.
    """

    day: object
    starts_at: object
    ends_at: object
    slot: object


def _availability_segment_boundaries(day_slots):
    boundaries = set()
    for slot in day_slots:
        boundaries.add(_slot_starts_at(slot))
        boundaries.add(_slot_ends_at(slot))
    return sorted(boundaries)


def _resolve_availability_segment_slot(day_slots, segment_start, segment_end):
    # Precedence mirrors `is_lesson_within_availability_slots`: an unavailable
    # record always wins, a date exception overrides the weekly schedule, and
    # the weekly schedule is the fallback when nothing overrides it.
    for slot in day_slots:
        if (
            not _slot_is_available(slot)
            and _slot_starts_at(slot) < segment_end
            and _slot_ends_at(slot) > segment_start
        ):
            return slot

    for slot in day_slots:
        if (
            _slot_is_available(slot)
            and _slot_date(slot) is not None
            and _slot_starts_at(slot) <= segment_start
            and _slot_ends_at(slot) >= segment_end
        ):
            return slot

    for slot in day_slots:
        if (
            _slot_is_available(slot)
            and _slot_date(slot) is None
            and _slot_starts_at(slot) <= segment_start
            and _slot_ends_at(slot) >= segment_end
        ):
            return slot

    return None


def _slots_touching_day(slots, day):
    weekday = day.weekday()
    return [
        slot
        for slot in slots
        if _slot_date(slot) == day or (_slot_date(slot) is None and _slot_weekday(slot) == weekday)
    ]


def _merge_adjacent_availability_segments(segments):
    # Adjacent elementary segments decided by the same record collapse into
    # one: a full-day override should read as a single block, not three.
    merged = []
    for segment in segments:
        previous = merged[-1] if merged else None
        if (
            previous is not None
            and previous.ends_at == segment.starts_at
            and _slot_uuid(previous.slot) == _slot_uuid(segment.slot)
        ):
            merged[-1] = ResolvedAvailabilitySegment(
                day=segment.day,
                starts_at=previous.starts_at,
                ends_at=segment.ends_at,
                slot=previous.slot,
            )
            continue
        merged.append(segment)
    return merged


def _build_resolved_availability_segments_for_day(day, day_slots):
    boundaries = _availability_segment_boundaries(day_slots)
    segments = []
    for segment_start, segment_end in zip(boundaries, boundaries[1:], strict=False):
        winning_slot = _resolve_availability_segment_slot(day_slots, segment_start, segment_end)
        if winning_slot is None:
            continue
        segments.append(
            ResolvedAvailabilitySegment(
                day=day,
                starts_at=segment_start,
                ends_at=segment_end,
                slot=winning_slot,
            )
        )
    return _merge_adjacent_availability_segments(segments)


def build_resolved_availability_segments(slots, date_from, date_to):
    """Splits `[date_from, date_to]` into resolved, non-overlapping segments.

    One owner scope at a time, because precedence means nothing across two instructors, and a stretch no record touches stays unrendered rather than defaulting to unavailable.
    """
    resolved_slots = list(slots)
    segments = []
    current_day = date_from
    while current_day <= date_to:
        day_slots = _slots_touching_day(resolved_slots, current_day)
        if day_slots:
            segments.extend(_build_resolved_availability_segments_for_day(current_day, day_slots))
        current_day += timedelta(days=1)
    return segments


def _build_weekly_slot_dicts(school, instructor, weekly_availability):
    slots = []
    for day_key, day_value in weekly_availability.items():
        if not day_value["enabled"]:
            continue
        weekday = (
            "MONDAY",
            "TUESDAY",
            "WEDNESDAY",
            "THURSDAY",
            "FRIDAY",
            "SATURDAY",
            "SUNDAY",
        ).index(day_key)
        slots.extend(
            {
                "school": school,
                "instructor": instructor,
                "weekday": weekday,
                "date": None,
                "starts_at": availability_range["from"],
                "ends_at": availability_range["to"],
                "is_available": True,
                "note": "",
            }
            for availability_range in day_value["ranges"]
        )
    return slots


def _build_exception_slot_dicts(school, instructor, date_exceptions):
    return [
        {
            "school": school,
            "instructor": instructor,
            "weekday": None,
            "date": item["date"],
            "starts_at": item["starts_at"],
            "ends_at": item["ends_at"],
            "is_available": item["is_available"],
            "note": item["note"],
        }
        for item in date_exceptions
    ]


def build_proposed_availability_slots(school, instructor, validated_data):
    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        )
    )

    weekly_slots = (
        _build_weekly_slot_dicts(
            school,
            instructor,
            validated_data["weeklyAvailability"],
        )
        if "weeklyAvailability" in validated_data
        else [slot for slot in existing_slots if slot.date is None]
    )
    exception_slots = (
        _build_exception_slot_dicts(
            school,
            instructor,
            validated_data["dateExceptions"],
        )
        if "dateExceptions" in validated_data
        else [slot for slot in existing_slots if slot.date is not None]
    )
    return [*weekly_slots, *exception_slots]


OUT_OF_REACH_STUDENT = "kursant poza Twoim zasięgiem"


def _format_lesson_conflict(lesson, *, named=True):
    starts_at = timezone.localtime(lesson.starts_at)
    ends_at = timezone.localtime(lesson.ends_at)
    student_name = _get_student_name(lesson) if named else OUT_OF_REACH_STUDENT
    return f"{starts_at:%d.%m.%Y} {starts_at:%H:%M}-{ends_at:%H:%M} ({student_name})"


def _get_student_name(lesson):
    student = lesson.get_student()
    if student is None:
        return "Kursant nieprzypisany"
    return get_user_display_name(student)


def _format_lesson_preview(lesson, *, named=True):
    starts_at = timezone.localtime(lesson.starts_at)
    ends_at = timezone.localtime(lesson.ends_at)
    return {
        "uuid": str(lesson.uuid),
        "date": starts_at.date().isoformat(),
        "from": starts_at.strftime("%H:%M"),
        "to": ends_at.strftime("%H:%M"),
        "studentName": (_get_student_name(lesson) if named else OUT_OF_REACH_STUDENT.capitalize()),
        "summary": _format_lesson_conflict(lesson, named=named),
    }


def lessons_named_to(lessons, viewer_membership):
    """The subset of `lessons` whose learner may be named to this reader.

    The school-level preview reads every branch, so a member scoped to one could otherwise force a collision and read a name off a lesson they cannot open.
    """
    if viewer_membership is None:
        return set()
    return set(
        apply_instructor_lesson_scope(
            DrivingLesson.objects.filter(pk__in=[lesson.pk for lesson in lessons]),
            viewer_membership,
        ).values_list("pk", flat=True)
    )


def get_availability_conflicting_lessons(
    school,
    instructor,
    proposed_slots,
    conflict_windows=None,
    previous_slots=None,
):
    lessons = DrivingLesson.objects.filter(
        school=school,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__gt=timezone.now(),
    ).select_related(
        "driving_hour_balance",
        "driving_hour_balance__user",
        "enrollment",
        "enrollment__user",
    )
    if instructor is not None:
        lessons = lessons.filter(instructor=instructor)

    # Report only lessons this change actually breaks: they were within the
    # previous availability but fall outside the new one. Lessons already outside
    # the schedule (soft model) are not reported again when editing another day.
    return [
        lesson
        for lesson in lessons.order_by("starts_at", "id")
        if _lesson_overlaps_conflict_windows(lesson, conflict_windows)
        and (
            previous_slots is None
            or is_lesson_within_availability_slots(
                previous_slots,
                lesson.starts_at,
                lesson.ends_at,
            )
        )
        and not is_lesson_within_availability_slots(
            proposed_slots,
            lesson.starts_at,
            lesson.ends_at,
        )
    ]


def _lesson_overlaps_conflict_windows(lesson, conflict_windows):
    if conflict_windows is None:
        return True
    if not conflict_windows:
        return False

    local_start = timezone.localtime(lesson.starts_at)
    local_end = timezone.localtime(lesson.ends_at)
    if local_start.date() != local_end.date():
        return True

    lesson_date = local_start.date()
    start_time = normalize_local_time(lesson.starts_at)
    end_time = normalize_local_time(lesson.ends_at)

    return any(
        window["date"] == lesson_date
        and start_time < window["ends_at"]
        and end_time > window["starts_at"]
        for window in conflict_windows
    )


def _date_exception_signature(slot):
    return (
        _slot_date(slot),
        _slot_starts_at(slot),
        _slot_ends_at(slot),
        _slot_is_available(slot),
    )


def _subtract_slot_signatures(left, right):
    remaining = list(right)
    difference = []
    for signature in left:
        try:
            index = remaining.index(signature)
        except ValueError:
            difference.append(signature)
            continue
        del remaining[index]
    return difference


def _signature_to_conflict_window(signature):
    date_value, starts_at, ends_at, _is_available = signature
    return {
        "date": date_value,
        "starts_at": starts_at,
        "ends_at": ends_at,
    }


def _build_date_exception_conflict_windows(existing_slots, proposed_slots):
    existing_signatures = [_date_exception_signature(slot) for slot in existing_slots]
    proposed_signatures = [_date_exception_signature(slot) for slot in proposed_slots]

    added_signatures = _subtract_slot_signatures(
        proposed_signatures,
        existing_signatures,
    )
    removed_signatures = _subtract_slot_signatures(
        existing_signatures,
        proposed_signatures,
    )

    risky_signatures = [signature for signature in added_signatures if not signature[3]]
    risky_signatures.extend(signature for signature in removed_signatures if signature[3])
    return [_signature_to_conflict_window(signature) for signature in risky_signatures]


def _build_conflict_windows_for_validated_data(school, instructor, validated_data):
    if "weeklyAvailability" in validated_data:
        return None
    if "dateExceptions" not in validated_data:
        return []

    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
            date__isnull=False,
        )
    )
    proposed_slots = _build_exception_slot_dicts(
        school,
        instructor,
        validated_data["dateExceptions"],
    )
    return _build_date_exception_conflict_windows(existing_slots, proposed_slots)


def _build_conflict_windows_for_created_date_exception(
    date_value,
    starts_at,
    ends_at,
    is_available,
):
    if is_available:
        return []
    return [
        {
            "date": date_value,
            "starts_at": starts_at,
            "ends_at": ends_at,
        }
    ]


def _build_conflict_windows_for_deleted_date_exception(slot):
    if not slot.is_available:
        return []
    return [
        {
            "date": slot.date,
            "starts_at": slot.starts_at,
            "ends_at": slot.ends_at,
        }
    ]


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
    school, instructor, validated_data, *, viewer_membership=None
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
        _format_lesson_preview(lesson, named=lesson.pk in named) for lesson in conflicting_lessons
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


def _raise_availability_conflict_error(conflicting_lessons, viewer_membership=None):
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
    conflicting_lessons = get_availability_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        previous_slots=_get_current_availability_slots(school, instructor),
    )
    if conflicting_lessons:
        _raise_availability_conflict_error(conflicting_lessons, viewer_membership)


def _build_proposed_slots_with_created_date_exception(
    school,
    instructor,
    date_value,
    starts_at,
    ends_at,
    is_available,
    note,
):
    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        )
    )
    return [
        *existing_slots,
        {
            "school": school,
            "instructor": instructor,
            "weekday": None,
            "date": date_value,
            "starts_at": starts_at,
            "ends_at": ends_at,
            "is_available": is_available,
            "note": note,
        },
    ]


def create_availability_date_exception(
    school, instructor, validated_data, *, viewer_membership=None
):
    date_value = validated_data["date"]
    starts_at = validated_data["starts_at"]
    ends_at = validated_data["ends_at"]
    is_available = validated_data["is_available"]
    note = validated_data["note"]

    proposed_slots = _build_proposed_slots_with_created_date_exception(
        school,
        instructor,
        date_value,
        starts_at,
        ends_at,
        is_available,
        note,
    )
    validate_availability_slot_overlaps(proposed_slots)
    conflict_windows = _build_conflict_windows_for_created_date_exception(
        date_value,
        starts_at,
        ends_at,
        is_available,
    )
    conflicting_lessons = get_availability_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        previous_slots=_get_current_availability_slots(school, instructor),
    )
    if conflicting_lessons:
        _raise_availability_conflict_error(conflicting_lessons, viewer_membership)

    return InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=date_value,
        starts_at=starts_at,
        ends_at=ends_at,
        is_available=is_available,
        note=note,
    )


def delete_availability_date_exception(
    school, instructor, exception_uuid, *, viewer_membership=None
):
    slot = get_object_or_404(
        InstructorAvailabilitySlot,
        school=school,
        instructor=instructor,
        uuid=exception_uuid,
        date__isnull=False,
    )
    proposed_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        ).exclude(id=slot.id)
    )
    conflict_windows = _build_conflict_windows_for_deleted_date_exception(slot)
    conflicting_lessons = get_availability_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        previous_slots=_get_current_availability_slots(school, instructor),
    )
    if conflicting_lessons:
        _raise_availability_conflict_error(conflicting_lessons, viewer_membership)

    slot.delete()
    return slot


@transaction.atomic
def replace_availability_slots(school, instructor, validated_data, *, viewer_membership=None):
    validate_availability_change_conflicts(
        school, instructor, validated_data, viewer_membership=viewer_membership
    )

    base_queryset = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if "weeklyAvailability" in validated_data:
        base_queryset.filter(date__isnull=True).delete()
        weekly_slots = [
            InstructorAvailabilitySlot(
                school=item["school"],
                instructor=item["instructor"],
                weekday=item["weekday"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in _build_weekly_slot_dicts(
                school,
                instructor,
                validated_data["weeklyAvailability"],
            )
        ]
        InstructorAvailabilitySlot.objects.bulk_create(weekly_slots)

    if "dateExceptions" in validated_data:
        base_queryset.filter(date__isnull=False).delete()
        exception_slots = [
            InstructorAvailabilitySlot(
                school=item["school"],
                instructor=item["instructor"],
                date=item["date"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in _build_exception_slot_dicts(
                school,
                instructor,
                validated_data["dateExceptions"],
            )
        ]
        InstructorAvailabilitySlot.objects.bulk_create(exception_slots)
