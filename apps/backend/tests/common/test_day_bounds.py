from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

pytestmark = pytest.mark.django_db

DAY = date(2026, 3, 17)


def local(day, clock):
    return timezone.make_aware(
        datetime.combine(day, clock),
        timezone.get_current_timezone(),
    )


def test_the_day_ends_at_the_next_midnight_not_at_time_max():
    """The trap this row removed (L26-HYG-02).

    Three implementations shared two names and disagreed here: one returned the
    next midnight, two returned 23:59:59.999999 of the same day. A `__lt`
    comparison against the second one drops the last microsecond of the day, and
    a `__lte` against the first counts 00:00 in two days at once.
    """
    start, end = get_local_day_bounds(DAY)

    assert start == local(DAY, time.min)
    assert end == local(DAY + timedelta(days=1), time.min)
    assert end != local(DAY, time.max)


def test_the_range_is_half_open_so_consecutive_days_never_overlap():
    _, first_end = get_local_day_bounds(DAY)
    second_start, _ = get_local_day_bounds(DAY + timedelta(days=1))

    # Touching, not overlapping: an event at exactly midnight belongs to the
    # second day and to that day only.
    assert first_end == second_start


def test_the_last_moment_before_midnight_is_inside_the_day():
    start, end = get_local_day_bounds(DAY)
    last_moment = local(DAY, time(23, 59, 59, 999999))

    assert start <= last_moment < end


def test_midnight_of_the_next_day_is_outside():
    _, end = get_local_day_bounds(DAY)

    assert not local(DAY + timedelta(days=1), time.min) < end
