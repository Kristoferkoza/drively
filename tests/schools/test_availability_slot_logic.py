"""Pure-function unit tests for the availability slot geometry.

These cover the DB-free core of ``apps.schools.services.availability``:
``is_lesson_within_availability_slots`` (does a lesson fit inside the
available/blackout slots) and ``validate_availability_slot_overlaps``
(reject overlapping ranges within the same weekday/date scope).

They complement the heavier API/DB tests in ``test_availability.py`` by
exercising boundary conditions directly on slot dicts, so they run without
touching the database.
"""

from datetime import datetime, time

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.services.availability import (
    is_lesson_within_availability_slots,
    validate_availability_slot_overlaps,
)


def _aware(year, month, day, hour, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.get_current_timezone())


def _weekly_slot(weekday, start, end, *, is_available=True):
    return {
        "weekday": weekday,
        "starts_at": start,
        "ends_at": end,
        "is_available": is_available,
    }


def _date_slot(date_value, start, end, *, is_available=True):
    return {
        "date": date_value,
        "starts_at": start,
        "ends_at": end,
        "is_available": is_available,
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
