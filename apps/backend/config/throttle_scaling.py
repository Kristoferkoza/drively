"""Scale every throttle rate by one factor, for a stack that is not production.

Pure on purpose: `settings.py` runs this while Django is still configuring, and
importing `apps.common.throttling` at that point would pull in DRF's
`SimpleRateThrottle`, whose class body reads the REST settings before they
exist. Regular expressions need nothing from Django.
"""

from __future__ import annotations

import re

from django.core.exceptions import ImproperlyConfigured

# "10/min", "5/24h", "1200/hour": a count, a slash, and whatever period string
# DRF's parser (apps/common/throttling.py) accepts. Only the count is scaled,
# so the window, and with it the shape of every limit, stays exactly as written.
RATE_PATTERN = re.compile(r"^(\d+)/(\S+)$")


def scale_throttle_rates(rates: dict[str, str], multiplier: int) -> dict[str, str]:
    """Multiply the request count of every rate; the periods stay as they are."""

    if not isinstance(multiplier, int) or multiplier < 1:
        raise ImproperlyConfigured(
            f"DJANGO_THROTTLE_RATE_MULTIPLIER must be a whole number of at least 1, "
            f"got {multiplier!r}"
        )
    if multiplier == 1:
        return dict(rates)

    scaled = {}
    for scope, rate in rates.items():
        match = RATE_PATTERN.match(rate)
        if match is None:
            raise ImproperlyConfigured(
                f"throttle rate for {scope!r} is not <count>/<period>: {rate!r}"
            )
        count, period = match.groups()
        scaled[scope] = f"{int(count) * multiplier}/{period}"
    return scaled
