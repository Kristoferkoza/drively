"""Time windows shared by the report selectors and the slot services."""

from datetime import date, timedelta


def month_window_start(today: date, *, months: int) -> date:
    """First day of the window, so that it spans `months` calendar months
    ending with the one `today` falls in."""
    year = today.year
    month = today.month - (months - 1)
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def window_months(start: date, today: date):
    """Every month from `start` to the one `today` falls in, as `YYYY-MM`."""
    year, month = start.year, start.month
    while (year, month) <= (today.year, today.month):
        yield f"{year:04d}-{month:02d}"
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)


def iter_dates(date_from: date, date_to: date):
    """Every date from `date_from` to `date_to`, both ends included."""
    current = date_from
    while current <= date_to:
        yield current
        current += timedelta(days=1)
