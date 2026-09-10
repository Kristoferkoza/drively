"""The anonymous discovery API exists only while the marketplace is on.

SCOPE-03: the web already answers 404 for the pages above these routes, but the
backend served them to anyone. An anonymous API listing schools' offers is
public matchmaking, so the pilot's regulatory reason for dropping the
marketplace covers it too.
"""

import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from tests.helpers.schools import create_school

pytestmark = pytest.mark.django_db


def marketplace_routes(school):
    return (
        ("get", "/api/v1/schools/search/", None),
        (
            "post",
            "/api/v1/schools/public/funnel-events/",
            {"eventType": "SCHOOL_LISTED", "sessionKey": "marketplace-flag-test"},
        ),
        ("get", "/api/v1/schools/public/sitemap/", None),
        ("get", f"/api/v1/schools/public/by-slug/{school.slug}/", None),
    )


@override_settings(FEATURE_MARKETPLACE=False)
def test_discovery_api_is_gone_while_the_marketplace_is_off():
    school = create_school("OSK Wyszukiwarka Wyłączona")
    client = APIClient()

    for method, path, payload in marketplace_routes(school):
        response = getattr(client, method)(path, payload, format="json")
        assert response.status_code == 404, f"{method.upper()} {path}"


@override_settings(FEATURE_MARKETPLACE=True)
def test_discovery_api_answers_again_once_the_marketplace_is_on():
    school = create_school("OSK Wyszukiwarka Włączona")
    client = APIClient()

    for method, path, payload in marketplace_routes(school):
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
