"""The global authenticated rate is a burst ceiling, not a daily quota: the window is per
minute and a throttled answer says how long to wait. ``THROTTLE_RATES`` is patched through
``throttle_rate``, since DRF reads it at import time and ``@override_settings`` misses it.
"""

import pytest
from django.conf import settings
from django.core.cache import cache

from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user
from tests.helpers.throttling import throttle_rate

pytestmark = pytest.mark.django_db

_ME = "/api/v1/auth/me/"


def test_authenticated_burst_limit_is_per_minute_not_per_day():
    """A daily window is what made the limiter unusable, so the shape is asserted."""
    rate = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]["user"]
    _count, _slash, period = rate.partition("/")
    assert period in {"min", "minute"}, (
        f"the global authenticated rate is {rate}; a daily window rebuilds the wall "
        "this rate was reshaped to remove"
    )


@throttle_rate("user")
def test_second_request_is_throttled_and_says_how_long_to_wait():
    cache.clear()
    user = create_user(email="burst@drively.com")
    client = authenticated_client(user)

    first = client.get(_ME)
    assert first.status_code == 200

    second = client.get(_ME)
    assert second.status_code == 429
    # Without Retry-After the interface has nothing to show but "unexpected
    # error", which is the defect this pairs with.
    assert "Retry-After" in second.headers
    assert int(second.headers["Retry-After"]) >= 0


@throttle_rate("user")
def test_one_account_hitting_the_limit_does_not_throttle_another():
    """The counter keys on the user, so a busy office cannot lock out an instructor."""
    cache.clear()
    busy = create_user(email="busy@drively.com")
    other = create_user(email="other@drively.com")

    busy_client = authenticated_client(busy)
    assert busy_client.get(_ME).status_code == 200
    assert busy_client.get(_ME).status_code == 429

    other_client = authenticated_client(other)
    assert other_client.get(_ME).status_code == 200
