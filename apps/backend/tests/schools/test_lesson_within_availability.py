from datetime import datetime, time

from django.utils import timezone

from apps.schools.services.availability_slot_fields import is_lesson_within_availability_slots

# Unit tests for the pure logic that matches lessons against availability windows
# (the core of the schedule). Slots are passed as dicts (the helpers accept both a
# dict and an object), with no database access - only range logic matters here.


def _dt(hour, minute=0, day=29):
    # 2026-06-29 is a Monday; the project timezone is Europe/Warsaw.
    return datetime(2026, 6, day, hour, minute, tzinfo=timezone.get_current_timezone())


def _weekly_slot(start_hour, end_hour, weekday, *, is_available=True):
    return {
        "date": None,
        "weekday": weekday,
        "starts_at": time(start_hour),
        "ends_at": time(end_hour),
        "is_available": is_available,
    }


def _date_slot(start_hour, end_hour, slot_date, *, is_available=True):
    return {
        "date": slot_date,
        "weekday": None,
        "starts_at": time(start_hour),
        "ends_at": time(end_hour),
        "is_available": is_available,
    }


def test_lesson_within_weekly_available_range_is_allowed():
    starts, ends = _dt(9), _dt(11)
    weekday = timezone.localtime(starts).weekday()
    slots = [_weekly_slot(8, 16, weekday)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is True


def test_lesson_within_date_exception_available_range_is_allowed():
    starts, ends = _dt(9), _dt(11)
    slot_date = timezone.localtime(starts).date()
    slots = [_date_slot(8, 16, slot_date)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is True


def test_lesson_blocked_by_overlapping_unavailable_slot():
    starts, ends = _dt(9), _dt(11)
    weekday = timezone.localtime(starts).weekday()
    slot_date = timezone.localtime(starts).date()
    slots = [
        _weekly_slot(8, 16, weekday, is_available=True),
        _date_slot(10, 12, slot_date, is_available=False),
    ]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False


def test_lesson_outside_available_ranges_is_rejected():
    starts, ends = _dt(9), _dt(11)
    weekday = timezone.localtime(starts).weekday()
    slots = [_weekly_slot(12, 16, weekday)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False


def test_lesson_not_fully_contained_is_rejected():
    starts, ends = _dt(9), _dt(13)
    weekday = timezone.localtime(starts).weekday()
    slots = [_weekly_slot(8, 12, weekday)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False


def test_lesson_spanning_two_days_is_rejected():
    starts = _dt(23, day=29)
    ends = _dt(1, day=30)
    weekday = timezone.localtime(starts).weekday()
    slots = [_weekly_slot(0, 23, weekday)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False


def test_no_slots_means_not_available():
    starts, ends = _dt(9), _dt(11)

    assert is_lesson_within_availability_slots([], starts, ends) is False


def test_lesson_across_adjacent_weekly_ranges_is_allowed():
    # 08:00-12:00 and 12:00-16:00 are one continuous day, as the slot generator reads them.
    starts, ends = _dt(11), _dt(12, 30)
    weekday = timezone.localtime(starts).weekday()
    slots = [_weekly_slot(8, 12, weekday), _weekly_slot(12, 16, weekday)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is True


def test_lesson_across_weekly_range_and_adjacent_date_exception_is_allowed():
    starts, ends = _dt(11), _dt(12, 30)
    weekday = timezone.localtime(starts).weekday()
    slot_date = timezone.localtime(starts).date()
    slots = [_weekly_slot(8, 12, weekday), _date_slot(12, 16, slot_date)]

    assert is_lesson_within_availability_slots(slots, starts, ends) is True


def test_unavailable_exception_inside_adjacent_ranges_still_rejects_lesson():
    starts, ends = _dt(11), _dt(12, 30)
    weekday = timezone.localtime(starts).weekday()
    slot_date = timezone.localtime(starts).date()
    slots = [
        _weekly_slot(8, 12, weekday),
        _weekly_slot(12, 16, weekday),
        {
            "date": slot_date,
            "weekday": None,
            "starts_at": time(12, 0),
            "ends_at": time(12, 15),
            "is_available": False,
        },
    ]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False


def test_lesson_across_midnight_between_adjacent_days_is_rejected():
    starts, ends = _dt(23), _dt(1, day=30)
    monday = timezone.localtime(starts).weekday()
    slots = [
        {
            "date": None,
            "weekday": monday,
            "starts_at": time(20, 0),
            "ends_at": time(23, 59),
            "is_available": True,
        },
        _weekly_slot(0, 4, (monday + 1) % 7),
    ]

    assert is_lesson_within_availability_slots(slots, starts, ends) is False
