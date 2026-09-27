"""A throttle rate a test can reach, on a clock that cannot move under it."""

import functools
import time
from unittest import mock

from rest_framework.throttling import SimpleRateThrottle


class _StoppedClock:
    """`time` as `apps.common.throttling` sees it, stopped at its first read, so every request of
    a test lands in one clock-aligned window. Only that module's clock stops; the database and
    the rest of the process keep real time.
    """

    def __init__(self):
        self._at = None

    def time(self):
        if self._at is None:
            self._at = time.time()
        return self._at


def throttle_rate(scope, rate="1/min"):
    """Lower one throttle scope for a test and stop the throttle clock: the two travel together,
    because a lowered rate without the stopped clock brings back the window race.
    """

    def decorate(test):
        lowered = mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {scope: rate})(test)

        @functools.wraps(lowered)
        def run(*args, **kwargs):
            with mock.patch("apps.common.throttling.time", _StoppedClock()):
                return lowered(*args, **kwargs)

        return run

    return decorate
