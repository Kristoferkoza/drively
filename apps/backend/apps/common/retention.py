"""Shared clock for retention windows.

Every retention rule needs the same sentence, "the moment N months before now", and it was written twice before a third window wanted it: one implementation, so the leap-year clamp cannot be right in one place and wrong in the next.
"""


def months_before(now, months: int):
    """Return the moment ``months`` calendar months before ``now``.

    Calendar months rather than a day count, which drifts across leap years, with 29 February clamping to the 28th; only whole years are exact, and anything else raises rather than quietly rounding.
    """
    if months % 12:
        raise ValueError("months_before currently supports whole years only")

    years = months // 12
    try:
        return now.replace(year=now.year - years)
    except ValueError:
        return now.replace(year=now.year - years, day=28)
