"""Pure-function unit tests for the availability slot geometry.

These cover the DB-free core of ``apps.schools.services.availability``:
``is_lesson_within_availability_slots`` (does a lesson fit inside the
available/blackout slots), ``validate_availability_slot_overlaps`` (reject
overlapping ranges within the same weekday/date scope), and
``build_resolved_availability_segments`` (QA-001: turn a weekly schedule and
its overlapping date exceptions into one already-decided segment per range,
instead of the calendar drawing them as two competing peers).

They complement the heavier API/DB tests in ``test_availability.py`` and
``test_calendar.py`` by exercising boundary conditions directly on slot
dicts, so they run without touching the database.
"""

from datetime import datetime, time

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.services.availability_segments import build_resolved_availability_segments
from apps.schools.services.availability_slot_fields import (
    is_lesson_within_availability_slots,
    validate_availability_slot_overlaps,
)


def _aware(year, month, day, hour, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.get_current_timezone())


def _weekly_slot(weekday, start, end, *, is_available=True, uuid=None):
    return {
        "weekday": weekday,
        "date": None,
        "starts_at": start,
        "ends_at": end,
        "is_available": is_available,
        "uuid": uuid,
    }


def _date_slot(date_value, start, end, *, is_available=True, uuid=None):
    return {
        "weekday": None,
        "date": date_value,
        "starts_at": start,
        "ends_at": end,
        "is_available": is_available,
        "uuid": uuid,
    }


# --- is_lesson_within_availability_slots -------------------------------------


def test_lesson_fits_inside_weekly_available_slot():
    start = _aware(2026, 7, 6, 9)  # Monday
    end = _aware(2026, 7, 6, 10)
    slots = [_weekly_slot(start.weekday(), time(8, 0), time(12, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is True


def test_lesson_fits_inside_date_exception_available_slot():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)
    slots = [_date_slot(start.date(), time(8, 0), time(12, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is True


def test_lesson_with_no_matching_slot_is_rejected():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)

    assert is_lesson_within_availability_slots([], start, end) is False


def test_weekly_slot_on_different_weekday_does_not_cover_lesson():
    start = _aware(2026, 7, 6, 9)  # Monday (weekday 0)
    end = _aware(2026, 7, 6, 10)
    other_weekday = (start.weekday() + 1) % 7
    slots = [_weekly_slot(other_weekday, time(8, 0), time(12, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is False


def test_slot_only_partially_overlapping_does_not_contain_lesson():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 11)
    # Available slot ends at 10:00, lesson runs until 11:00 -> not contained.
    slots = [_weekly_slot(start.weekday(), time(8, 0), time(10, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is False


def test_exact_boundary_match_is_contained():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)
    slots = [_weekly_slot(start.weekday(), time(9, 0), time(10, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is True


def test_blackout_slot_overlap_beats_available_weekly_slot():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)
    slots = [
        _weekly_slot(start.weekday(), time(8, 0), time(12, 0)),
        _date_slot(start.date(), time(9, 30), time(10, 30), is_available=False),
    ]

    assert is_lesson_within_availability_slots(slots, start, end) is False


def test_non_overlapping_blackout_does_not_block_lesson():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)
    slots = [
        _weekly_slot(start.weekday(), time(8, 0), time(12, 0)),
        _date_slot(start.date(), time(14, 0), time(15, 0), is_available=False),
    ]

    assert is_lesson_within_availability_slots(slots, start, end) is True


def test_lesson_spanning_two_days_is_rejected():
    start = _aware(2026, 7, 6, 23)
    end = _aware(2026, 7, 7, 1)
    slots = [_weekly_slot(start.weekday(), time(0, 0), time(23, 59))]

    assert is_lesson_within_availability_slots(slots, start, end) is False


def test_date_exception_for_other_date_does_not_cover_lesson():
    start = _aware(2026, 7, 6, 9)
    end = _aware(2026, 7, 6, 10)
    slots = [_date_slot(start.date().replace(day=7), time(8, 0), time(12, 0))]

    assert is_lesson_within_availability_slots(slots, start, end) is False


# --- validate_availability_slot_overlaps -------------------------------------


def test_overlap_validation_passes_for_empty_slots():
    validate_availability_slot_overlaps([])


def test_non_overlapping_weekly_ranges_are_valid():
    slots = [
        _weekly_slot(0, time(8, 0), time(10, 0)),
        _weekly_slot(0, time(10, 0), time(12, 0)),  # adjacent, not overlapping
    ]

    validate_availability_slot_overlaps(slots)


def test_overlapping_weekly_ranges_raise_with_weekly_field():
    slots = [
        _weekly_slot(0, time(8, 0), time(11, 0)),
        _weekly_slot(0, time(10, 0), time(12, 0)),
    ]

    with pytest.raises(ValidationError) as excinfo:
        validate_availability_slot_overlaps(slots)

    assert "weeklyAvailability" in excinfo.value.detail


def test_overlap_on_different_weekdays_is_valid():
    slots = [
        _weekly_slot(0, time(8, 0), time(12, 0)),
        _weekly_slot(1, time(8, 0), time(12, 0)),
    ]

    validate_availability_slot_overlaps(slots)


def test_overlapping_date_exceptions_raise_with_date_field():
    date_value = _aware(2026, 7, 6, 0).date()
    slots = [
        _date_slot(date_value, time(8, 0), time(11, 0)),
        _date_slot(date_value, time(10, 0), time(12, 0)),
    ]

    with pytest.raises(ValidationError) as excinfo:
        validate_availability_slot_overlaps(slots)

    assert "dateExceptions" in excinfo.value.detail


def test_overlapping_date_exceptions_on_different_dates_are_valid():
    first = _aware(2026, 7, 6, 0).date()
    second = _aware(2026, 7, 7, 0).date()
    slots = [
        _date_slot(first, time(8, 0), time(12, 0)),
        _date_slot(second, time(8, 0), time(12, 0)),
    ]

    validate_availability_slot_overlaps(slots)


# --- build_resolved_availability_segments ------------------------------------


def test_full_day_unavailability_override_collapses_into_one_segment():
    # QA-001's own reproduction: a weekly schedule (12:00-17:00) and a
    # full-day exception (00:00-23:59, unavailable) on the same day must
    # resolve into one decided segment, not two overlapping peers.
    day = _aware(2026, 8, 11, 0).date()
    weekly = _weekly_slot(day.weekday(), time(12, 0), time(17, 0), uuid="weekly-1")
    exception = _date_slot(day, time(0, 0), time(23, 59), is_available=False, uuid="exception-1")

    segments = build_resolved_availability_segments([weekly, exception], day, day)

    assert len(segments) == 1
    segment = segments[0]
    assert segment.day == day
    assert segment.starts_at == time(0, 0)
    assert segment.ends_at == time(23, 59)
    assert segment.slot["uuid"] == "exception-1"
    assert segment.slot["is_available"] is False


def test_partial_unavailability_override_splits_into_three_segments():
    day = _aware(2026, 7, 6, 0).date()  # Monday
    weekly = _weekly_slot(day.weekday(), time(8, 0), time(16, 0), uuid="weekly-1")
    exception = _date_slot(day, time(12, 0), time(13, 0), is_available=False, uuid="exception-1")

    segments = build_resolved_availability_segments([weekly, exception], day, day)

    assert [(segment.starts_at, segment.ends_at, segment.slot["uuid"]) for segment in segments] == [
        (time(8, 0), time(12, 0), "weekly-1"),
        (time(12, 0), time(13, 0), "exception-1"),
        (time(13, 0), time(16, 0), "weekly-1"),
    ]
    assert segments[0].slot["is_available"] is True
    assert segments[1].slot["is_available"] is False
    assert segments[2].slot["is_available"] is True


def test_extra_availability_exception_outside_weekly_schedule_resolves_alone():
    day = _aware(2026, 7, 12, 0).date()  # Sunday, no weekly schedule that day
    other_weekday_slot = _weekly_slot(
        (day.weekday() + 1) % 7, time(8, 0), time(16, 0), uuid="weekly-other-day"
    )
    exception = _date_slot(day, time(10, 0), time(12, 0), uuid="exception-extra")

    segments = build_resolved_availability_segments([other_weekday_slot, exception], day, day)

    assert len(segments) == 1
    assert segments[0].starts_at == time(10, 0)
    assert segments[0].ends_at == time(12, 0)
    assert segments[0].slot["uuid"] == "exception-extra"
    assert segments[0].slot["is_available"] is True


def test_portion_of_day_with_no_record_stays_unrendered():
    # A day only partially covered by the weekly schedule renders only the
    # covered portion. The uncovered rest is not defaulted to "unavailable":
    # that default only resolves a single proposed lesson, it is not what the
    # calendar draws for a stretch of the day nobody declared anything about.
    day = _aware(2026, 7, 6, 0).date()  # Monday
    weekly = _weekly_slot(day.weekday(), time(8, 0), time(12, 0), uuid="weekly-1")

    segments = build_resolved_availability_segments([weekly], day, day)

    assert len(segments) == 1
    assert segments[0].starts_at == time(8, 0)
    assert segments[0].ends_at == time(12, 0)


def test_day_with_no_relevant_slot_yields_no_segments():
    day = _aware(2026, 7, 6, 0).date()  # Monday
    other_weekday_slot = _weekly_slot(
        (day.weekday() + 1) % 7, time(8, 0), time(12, 0), uuid="weekly-other-day"
    )

    segments = build_resolved_availability_segments([other_weekday_slot], day, day)

    assert segments == []


def test_adjacent_segments_from_different_records_are_not_merged():
    # Two back-to-back date exceptions happen to share a boundary and the
    # same resolved state, but they are different records: the calendar must
    # not silently fuse them into one, since dragging the merged block would
    # then not correspond to either one's own stored range.
    day = _aware(2026, 7, 6, 0).date()
    morning = _date_slot(day, time(8, 0), time(12, 0), uuid="exception-a")
    afternoon = _date_slot(day, time(12, 0), time(16, 0), uuid="exception-b")

    segments = build_resolved_availability_segments([morning, afternoon], day, day)

    assert [segment.slot["uuid"] for segment in segments] == [
        "exception-a",
        "exception-b",
    ]


def test_multi_day_range_only_emits_segments_for_touched_days():
    first_day = _aware(2026, 7, 6, 0).date()
    second_day = _aware(2026, 7, 7, 0).date()
    third_day = _aware(2026, 7, 8, 0).date()
    exception = _date_slot(second_day, time(9, 0), time(10, 0), uuid="exception-1")

    segments = build_resolved_availability_segments([exception], first_day, third_day)

    assert len(segments) == 1
    assert segments[0].day == second_day
