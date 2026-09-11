"""Whose address an address-keyed limit actually counts.

Every call the web makes to this backend opens its own socket, so before the web
forwarded the caller's address there was one address for the whole site: `login`
at 10/min stopped meaning ten attempts per person and started meaning ten for
everyone at once, and the sixth guest of the day could not sit the mock exam.

What decides the answer is `NUM_PROXIES`, which is how many hops in front of this
service are trusted to have appended an address. The two properties below are the
ones that make it either a fix or a hole:

* trusting one hop has to give two callers two buckets, otherwise forwarding the
  address bought nothing;
* trusting nothing has to ignore the header completely, because this backend is
  reachable directly by the mobile app, and a header anyone can write is a limit
  anyone can reset. That is the audit of 2026-08-01 in one sentence, and it is
  why the shipped default is 0.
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
    """The shipped default, and the reason it is the default.

    Both requests arrive on the same socket carrying different invented
    addresses. Honouring them would hand every anonymous caller a fresh budget
    for the price of one header.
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
