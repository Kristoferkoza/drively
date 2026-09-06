"""The stopped throttle clock keeps a two-request test inside one window.

Windows are aligned to the clock (`window_start`), so two requests either side
of a minute boundary land in different windows and the second one is let
through. The first test drives the throttle's clock by hand to show that race;
the second shows `throttle_rate` closing it, with the real clock moving the
same way underneath.
"""

from unittest import mock

import pytest
from django.core.cache import cache, caches
from django.core.cache.backends.locmem import LocMemCache
from rest_framework.throttling import SimpleRateThrottle

from apps.common.throttling import get_throttle_cache
from tests.helpers.api import authenticated_client
from tests.helpers.throttling import throttle_rate
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

_ME = "/api/v1/auth/me/"
# A minute boundary; the tests sit one hundredth of a second either side of it.
_BOUNDARY = 1_800_000_000.0


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"user": "1/min"})
def test_a_moving_clock_opens_a_new_window_between_two_requests():
    cache.clear()
    client = authenticated_client(create_user(email="race@drively.com"))
    clock = mock.Mock()
    with mock.patch("apps.common.throttling.time", clock):
        clock.time.return_value = _BOUNDARY - 0.01
        assert client.get(_ME).status_code == 200
        clock.time.return_value = _BOUNDARY + 0.01
        assert client.get(_ME).status_code == 200


@throttle_rate("user")
def test_the_stopped_clock_keeps_both_requests_in_one_window():
    cache.clear()
    client = authenticated_client(create_user(email="race@drively.com"))
    real = mock.Mock()
    with mock.patch("tests.helpers.throttling.time", real):
        real.time.return_value = _BOUNDARY - 0.01
        assert client.get(_ME).status_code == 200
        real.time.return_value = _BOUNDARY + 0.01
        assert client.get(_ME).status_code == 429


def test_pytest_counts_throttles_in_a_per_process_cache():
    """Both aliases in memory, in both lanes (`tests/conftest.py`).

    The base settings put the throttle counters in the dev stack's Redis and
    the default cache in a file shared across processes; on either, clearing
    between tests reaches every other process. Pinned so a change in the
    settings, or in when `pytest_configure` runs against the cache handler,
    cannot quietly hand the suite a shared backend again.
    """
    assert isinstance(get_throttle_cache(), LocMemCache)
    assert isinstance(caches["default"], LocMemCache)
