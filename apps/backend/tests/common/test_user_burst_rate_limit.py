"""The global authenticated rate is a burst ceiling, not a daily quota.

The audit of 2026-08-07 measured a panel view at 6 to 15 requests, so the previous
1000/day ran out after roughly 110 page views and then answered 429 to every route
for the rest of the day. These tests pin the two properties that make the new shape
usable: the window is per minute, and a throttled answer says how long to wait.

The rate is patched down to 1/min so the limit is reachable in two requests.
Patching ``SimpleRateThrottle.THROTTLE_RATES`` is the deterministic route - DRF
resolves that class attribute at import time, so ``@override_settings`` does not
reliably reach it (same reason as ``test_document_upload_rate_limit``).
"""

from unittest import mock

import pytest
from django.conf import settings
from django.core.cache import cache
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle

from tests.helpers.schools import create_user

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


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"user": "1/min"})
def test_second_request_is_throttled_and_says_how_long_to_wait():
    cache.clear()
    user = create_user(email="burst@drively.com")
    client = APIClient()
    client.force_authenticate(user=user)

    first = client.get(_ME)
    assert first.status_code == 200

    second = client.get(_ME)
    assert second.status_code == 429
    # Without Retry-After the interface has nothing to show but "unexpected
    # error", which is the defect this pairs with.
    assert "Retry-After" in second.headers
    assert int(second.headers["Retry-After"]) >= 0


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"user": "1/min"})
def test_one_account_hitting_the_limit_does_not_throttle_another():
    """The counter keys on the user, so a busy office cannot lock out an instructor."""
    cache.clear()
    busy = create_user(email="busy@drively.com")
    other = create_user(email="other@drively.com")

    busy_client = APIClient()
    busy_client.force_authenticate(user=busy)
    assert busy_client.get(_ME).status_code == 200
    assert busy_client.get(_ME).status_code == 429

    other_client = APIClient()
    other_client.force_authenticate(user=other)
    assert other_client.get(_ME).status_code == 200
