"""Whose address an address-keyed limit counts, decided by `NUM_PROXIES`: trusting one hop
must give two callers two buckets, and trusting none must ignore the header entirely,
since the mobile app reaches this backend directly and anyone can write that header.
"""

import pytest
from django.core.cache import cache
from django.test import override_settings
from rest_framework.settings import api_settings
from rest_framework.test import APIClient

from tests.helpers.throttling import throttle_rate

pytestmark = pytest.mark.django_db

CATEGORIES = "/api/v1/licensing/categories/"

FIRST_CALLER = "203.0.113.10"
SECOND_CALLER = "203.0.113.11"


def trusting(hops):
    """Run the test as a deployment with `hops` trusted proxies in front."""

    return override_settings(REST_FRAMEWORK={**api_settings.user_settings, "NUM_PROXIES": hops})


@trusting(1)
@throttle_rate("anon")
def test_one_trusted_hop_gives_two_callers_two_buckets():
    cache.clear()
    client = APIClient()

    first = client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=FIRST_CALLER)
    second = client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=SECOND_CALLER)

    assert first.status_code == 200
    assert second.status_code == 200, (
        "the second caller was refused on the first caller's allowance, so the "
        "forwarded address is not reaching the bucket key"
    )


@trusting(1)
@throttle_rate("anon")
def test_one_trusted_hop_still_counts_a_single_caller():
    """Separate buckets are worthless if none of them ever fills."""

    cache.clear()
    client = APIClient()

    client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=FIRST_CALLER)
    again = client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=FIRST_CALLER)

    assert again.status_code == 429


@trusting(0)
@throttle_rate("anon")
def test_trusting_nothing_ignores_an_address_the_caller_wrote():
    """The shipped default: invented addresses on one socket must not buy
    every anonymous caller a fresh budget.
    """

    cache.clear()
    client = APIClient()

    first = client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=FIRST_CALLER)
    second = client.get(CATEGORIES, HTTP_X_FORWARDED_FOR=SECOND_CALLER)

    assert first.status_code == 200
    assert second.status_code == 429, (
        "an invented X-Forwarded-For bought a second allowance, which is the "
        "hole NUM_PROXIES=0 exists to close"
    )
