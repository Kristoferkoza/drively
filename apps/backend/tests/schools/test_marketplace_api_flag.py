"""The anonymous discovery API exists only while the marketplace is on.

SCOPE-03: the web already answers 404 for the pages above these routes, but the
backend served them to anyone. An anonymous API listing schools' offers is
public matchmaking, so the pilot's regulatory reason for dropping the
marketplace covers it too.
"""

import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolCourseOffer
from tests.helpers.schools import create_school

pytestmark = pytest.mark.django_db


def _school_with_offer(name):
    """A school reachable by slug and by uuid, with an offer to open and to buy."""

    school = create_school(name)
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
    )
    return school, offer


def marketplace_routes(school, offer):
    """Every anonymous route that exists only to run the catalogue and the search.

    Listed by address rather than by view, because what has to be shut is what a
    stranger can type, and a route added to the tree without the flag would show
    up here as a gap rather than as a passing test.
    """
    return (
        ("get", "/api/v1/schools/search/", None),
        (
            "post",
            "/api/v1/schools/public/funnel-events/",
            {"eventType": "SCHOOL_LISTED", "sessionKey": "marketplace-flag-test"},
        ),
        ("get", "/api/v1/schools/public/sitemap/", None),
        ("get", "/api/v1/schools/public/cities/", None),
        ("get", f"/api/v1/schools/public/by-slug/{school.slug}/", None),
        ("get", f"/api/v1/schools/public/{school.uuid}/", None),
        ("get", f"/api/v1/schools/public/{school.uuid}/reviews/", None),
        (
            "post",
            f"/api/v1/schools/public/{school.uuid}/leads/",
            {
                "firstName": "Ala",
                "lastName": "Kandydatka",
                "email": "ala@kandydatka.example",
                "phone": "+48 500 100 200",
                "category": "B",
            },
        ),
        ("get", f"/api/v1/schools/course-offers/{offer.uuid}/", None),
        (
            "post",
            f"/api/v1/schools/course-offers/{offer.uuid}/enroll/",
            {"category": "B"},
        ),
    )


@override_settings(FEATURE_MARKETPLACE=False)
def test_discovery_api_is_gone_while_the_marketplace_is_off():
    school, offer = _school_with_offer("OSK Wyszukiwarka Wyłączona")
    client = APIClient()

    for method, path, payload in marketplace_routes(school, offer):
        response = getattr(client, method)(path, payload, format="json")
        assert response.status_code == 404, f"{method.upper()} {path}"


@override_settings(FEATURE_MARKETPLACE=True)
def test_discovery_api_answers_again_once_the_marketplace_is_on():
    school, offer = _school_with_offer("OSK Wyszukiwarka Włączona")
    client = APIClient()

    for method, path, payload in marketplace_routes(school, offer):
        response = getattr(client, method)(path, payload, format="json")
        assert response.status_code != 404, f"{method.upper()} {path}"


@override_settings(FEATURE_MARKETPLACE=False)
def test_the_page_for_schools_keeps_its_lead_form_with_the_marketplace_off():
    """The pilot sells to schools, so this one route stays anonymous on purpose."""

    response = APIClient().post(
        "/api/v1/schools/public/school-leads/",
        {
            "schoolName": "OSK Zainteresowana",
            "city": "Warszawa",
            "email": "kontakt@osk-zainteresowana.example",
        },
        format="json",
    )

    assert response.status_code != 404
