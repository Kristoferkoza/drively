"""A throttle rate a test can reach, on a clock that cannot move under it."""

import functools
import time
from unittest import mock

from rest_framework.throttling import SimpleRateThrottle


class _StoppedClock:
    """`time` as `apps.common.throttling` sees it, stopped at its first read.

    The counters live in fixed windows aligned to the clock (`window_start`),
    so a test that lowers a rate to `1/min` and sends two requests fails
    whenever the second one lands in the next minute: the full PostgreSQL
    lane hit that once in 2785 tests on 2026-09-06, two DELETEs either side
    of 00:04:00. Stopping the clock the throttle reads keeps every request
    of a test in one window. Only that module's clock stops; the database,
    the ORM and the rest of the process keep real time.
    """

    def __init__(self):
        self._at = None

    def time(self):
        if self._at is None:
            self._at = time.time()
        return self._at


def throttle_rate(scope, rate="1/min"):
    """Lower one throttle scope for a test and stop the throttle clock.

    The production rates are generous on purpose, so a test that wants to see
    the limit lowers one scope to something two requests can reach. Patching
    `THROTTLE_RATES` by hand works too, but reintroduces the window race the
    stopped clock exists to remove, which is why the two travel together.
    """

    def decorate(test):
        lowered = mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {scope: rate})(test)

        @functools.wraps(lowered)
        def run(*args, **kwargs):
            with mock.patch("apps.common.throttling.time", _StoppedClock()):
                return lowered(*args, **kwargs)

        return run

    return decorate
