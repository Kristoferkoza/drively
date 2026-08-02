from datetime import datetime, time, timedelta

from django.utils import timezone


def get_local_day_bounds(day):
    """The local calendar day as a half-open range: ``[start, next midnight)``.

    One function, one meaning (L26-HYG-02). There used to be three: two named
    `get_local_day_bounds` and one `_local_day_bounds`, and **they did not agree
    about where a day ends**. One returned the next midnight, the other two
    returned `time.max`, which is 23:59:59.999999 of the same day. Same name,
    different answer, in the same app.

    Half-open is the one that survives both comparisons. Paired with `__lt`, the
    `time.max` version quietly drops the last microsecond of the day; paired with
    `__lte`, the next-midnight version counts an event at exactly 00:00 in two
    days at once. With `[start, next midnight)` and `__gte` / `__lt` neither can
    happen, and that is the pair every caller now uses.
    """
    timezone_obj = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), timezone_obj)
    return start, start + timedelta(days=1)
