"""Time windows shared by the report selectors and the slot services.

Each of these existed once per report before, which is how three of the five
copies of the clamp drifted to different defaults without anyone noticing they
were the same function.
"""

from datetime import date, timedelta


def clamp_window_days(raw_value, *, default: int, maximum: int) -> int:
    """Clamp the requested window instead of failing on a silly number."""
    try:
        days = int(raw_value)
    except (TypeError, ValueError):
        return default
    return max(1, min(days, maximum))


def month_window_start(today: date, *, months: int) -> date:
    """First day of the window, so that it spans `months` calendar months
    ending with the one `today` falls in."""
    year = today.year
    month = today.month - (months - 1)
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def iter_dates(date_from: date, date_to: date):
    """Every date from `date_from` to `date_to`, both ends included."""
    current = date_from
    while current <= date_to:
        yield current
        current += timedelta(days=1)
