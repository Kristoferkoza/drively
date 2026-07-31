"""Shared clock for retention windows.

Every retention rule in the product needs the same sentence - "the moment N
months before now" - and it was written twice, identically, before a third
window needed it. One implementation, so the leap-year clamp cannot be right in
one place and wrong in the next.
"""


def months_before(now, months: int):
    """Return the moment ``months`` calendar months before ``now``.

    Calendar months rather than a fixed day count: a day count drifts across
    leap years, and these deadlines are read by people (and in one case by a
    statute) as months. 29 February has no counterpart a whole year back and
    clamps to 28 February.

    Only whole years are exact here, which is all the product asks for so far
    (12, 24). A window that is not a multiple of twelve would need real month
    arithmetic, and this deliberately raises rather than quietly rounding.
    """
    if months % 12:
        raise ValueError("months_before currently supports whole years only")

    years = months // 12
    try:
        return now.replace(year=now.year - years)
    except ValueError:
        return now.replace(year=now.year - years, day=28)
