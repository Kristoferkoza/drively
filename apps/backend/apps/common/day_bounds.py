from datetime import date, datetime, time, timedelta

from django.utils import timezone


def get_local_day_bounds(day):
    """The local calendar day as a half-open range: ``[start, next midnight)``.

    Half-open is the shape that survives both comparisons: a `time.max` end drops the last microsecond under `__lt`, and a midnight end counts 00:00 in two days under `__lte`.
    """
    timezone_obj = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), timezone_obj)
    return start, start + timedelta(days=1)


def week_start_for(value: date) -> date:
    """The Monday on or before ``value``: a calendar week, so two readers describe the same one."""
    return value - timedelta(days=value.weekday())
