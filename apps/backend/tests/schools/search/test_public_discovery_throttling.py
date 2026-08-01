"""L26-SEC-10 slice 1/2: reading the catalogue has its own budget.

Every public read used to draw on the shared `anon` bucket of 100 requests a
day, which covered about two visits from one address. After that the public site
answered 429 to everyone until the next day - the audit of 2026-08-01 reproduced
it with a single `curl`. The first test here walks the anonymous path five times
against the **shipped** rates, because a limit that only passes when a test dials
it down proves nothing about the site people will open.

The remaining tests dial rates down on purpose: they are about which bucket a
request lands in, and that is only observable when a bucket can be emptied.
"""

from unittest import mock

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db

CITIES = "/api/v1/schools/public/cities/"
SEARCH = "/api/v1/schools/search/?city=warszawa"
CATEGORIES = "/api/v1/licensing/categories/"
FUNNEL = "/api/v1/schools/public/funnel-events/"


@pytest.fixture()
def catalogue():
    """Two schools, because comparing is one of the five steps of the path."""

    category = LicenseCategory.objects.get(code="B")
    schools = []
    for index in (1, 2):
        school = DrivingSchool.objects.create(
            name=f"OSK Limit {index}",
            city="Warszawa",
            email=f"limit{index}@example.com",
            rating=4.5,
            latitude=52.2297,
            longitude=21.0122,
        )
        SchoolCourseOffer.objects.create(school=school, category=category, base_price=4000)
        schools.append(school)
    return schools


def walkthrough(client, schools):
    """One anonymous visit: city, results, profile, offer, comparison."""

    first, second = schools
    offer = first.course_offers.first()
    return [
        client.get(CITIES),
        client.get(SEARCH),
        client.get(f"/api/v1/schools/public/by-slug/{first.slug}/"),
        client.get(f"/api/v1/schools/public/{first.uuid}/reviews/"),
        client.get(f"/api/v1/schools/course-offers/{offer.uuid}/"),
        client.get(f"/api/v1/schools/public/{first.uuid}/"),
        client.get(f"/api/v1/schools/public/{second.uuid}/"),
    ]


def test_five_walkthroughs_from_one_address_are_never_throttled(catalogue):
    cache.clear()
    client = APIClient()

    responses = [response for _ in range(5) for response in walkthrough(client, catalogue)]

    assert [response.status_code for response in responses] == [200] * len(responses)


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"anon": "1/min"})
def test_catalogue_reads_do_not_spend_the_shared_anonymous_budget(catalogue):
    """The bucket the sign-up form and the guest exam draw on is left alone."""

    cache.clear()
    client = APIClient()

    walkthrough(client, catalogue)
    after_browsing = client.get(CATEGORIES)
    exhausted = client.get(CATEGORIES)
    still_reading = client.get(CITIES)

    # Seven catalogue reads did not touch the anon budget, so the first request
    # that does still gets its one allowance.
    assert after_browsing.status_code == 200
    assert exhausted.status_code == 429
    # And an exhausted anon budget does not close the catalogue.
    assert still_reading.status_code == 200


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"funnel_beacon": "1/min"})
def test_funnel_beacons_cannot_close_the_catalogue(catalogue):
    """Measuring the funnel is not worth answering 429 to a reader."""

    cache.clear()
    client = APIClient()
    beacon = {"eventType": "SEARCH_RESULTS", "sessionKey": "sesja-limitu-1234"}

    first = client.post(FUNNEL, beacon, format="json")
    second = client.post(FUNNEL, {**beacon, "eventType": "SCHOOL_PROFILE"}, format="json")
    reading = client.get(CITIES)

    assert first.status_code == 201
    assert second.status_code == 429
    assert reading.status_code == 200


@mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"public_discovery": "1/min"})
def test_the_catalogue_budget_is_still_a_limit(catalogue):
    """A scraper is the reason the scope exists, not a reason to remove it."""

    cache.clear()
    client = APIClient()

    first = client.get(CITIES)
    second = client.get(SEARCH)
    beacon = client.post(
        FUNNEL,
        {"eventType": "SEARCH_RESULTS", "sessionKey": "sesja-limitu-5678"},
        format="json",
    )

    assert first.status_code == 200
    # One budget across the whole catalogue: a different read still spends it.
    assert second.status_code == 429
    # The beacon keeps its own.
    assert beacon.status_code == 201
