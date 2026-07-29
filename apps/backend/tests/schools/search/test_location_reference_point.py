"""L26-DISC-01 — a district is a point of reference, not a filter.

The G3 decision (2026-07-21) says the learner's district orders the results and
does not shrink the supply. Two things follow, and neither held before:

1. A reference point with no radius must not drop a school whose owner never
   geocoded it. Excluding it hides a real school over metadata the learner
   cannot see and did not ask about.
2. A radius that matches nothing must not produce an empty page while the city
   demonstrably has schools. "No schools here" is the one thing the search must
   never say when it is false.
"""

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer

pytestmark = pytest.mark.django_db

SEARCH_URL = "/api/v1/schools/search/"
# Central Warsaw, used as the reference point in every case below.
CENTRE = {"latitude": "52.229700", "longitude": "21.013200"}


def _school(name, *, latitude=None, longitude=None, rating=4.5):
    school = DrivingSchool.objects.create(
        name=name,
        city="Warszawa",
        street=f"ul. {name} 1",
        email=f"{name.lower().replace(' ', '-')}@example.com",
        phone="+48 123 123 123",
        latitude=latitude,
        longitude=longitude,
        rating=rating,
        pass_rate=70,
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )
    return school


def test_reference_point_without_radius_keeps_a_school_that_has_no_coordinates():
    located = _school("OSK Blisko", latitude="52.229700", longitude="21.013200")
    unlocated = _school("OSK Bez lokalizacji")

    response = APIClient().get(
        SEARCH_URL,
        {"category": "B", **CENTRE, "sort": "distance"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    # Ordered: measurable first, unknown last - and the unknown one says so
    # rather than pretending to a distance.
    assert [item["uuid"] for item in response.data["items"]] == [
        str(located.uuid),
        str(unlocated.uuid),
    ]
    assert response.data["items"][1]["distanceKm"] is None
    assert response.data["locationWidened"] is False


def test_radius_that_matches_nothing_widens_instead_of_emptying_the_page():
    far = _school("OSK Daleko", latitude="52.400600", longitude="20.926200")

    response = APIClient().get(
        SEARCH_URL,
        {"category": "B", **CENTRE, "radiusKm": "1", "sort": "distance"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(far.uuid)
    # The client has to say this out loud: results quietly outside the radius the
    # learner set would be a different lie.
    assert response.data["locationWidened"] is True


def test_radius_that_matches_something_still_filters_and_says_nothing_was_widened():
    near = _school("OSK Blisko", latitude="52.229700", longitude="21.013200")
    _school("OSK Daleko", latitude="52.400600", longitude="20.926200")

    response = APIClient().get(
        SEARCH_URL,
        {"category": "B", **CENTRE, "radiusKm": "5", "sort": "distance"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(near.uuid)
    assert response.data["locationWidened"] is False


def test_widening_is_not_announced_when_a_later_filter_empties_the_page_anyway():
    # A radius widened into a list that the pass-rate filter then empties is an
    # empty list again; announcing "we widened the search" over nothing is noise.
    _school("OSK Daleko", latitude="52.400600", longitude="20.926200")

    response = APIClient().get(
        SEARCH_URL,
        {
            "category": "B",
            **CENTRE,
            "radiusKm": "1",
            "minPassRate": "99",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 0
    assert response.data["locationWidened"] is False


def test_search_without_a_reference_point_says_nothing_about_widening():
    _school("OSK Bez lokalizacji")

    response = APIClient().get(SEARCH_URL, {"category": "B"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["locationWidened"] is False
