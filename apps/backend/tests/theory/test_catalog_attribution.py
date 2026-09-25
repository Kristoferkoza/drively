"""The theory screens name where the questions come from (LEGAL-06).

The owner's decision is to serve the ministry's catalogue online with an
attribution rather than a licence, so the sentence carrying that attribution is
the product's side of the bargain and is worth a test.
"""

import pytest
from rest_framework.test import APIClient

from apps.theory.catalog_attribution import format_catalog_version
from apps.theory.models import CatalogReleaseStatus, QuestionCatalogRelease

pytestmark = pytest.mark.django_db

ATTRIBUTION_URL = "/api/v1/theory/public/catalog/"


def test_attribution_names_the_ministry_and_the_published_version():
    QuestionCatalogRelease.objects.create(
        version="2026-07",
        status=CatalogReleaseStatus.PUBLISHED,
    )

    response = APIClient().get(ATTRIBUTION_URL)

    assert response.status_code == 200
    assert response.data["attribution"] == (
        "Pytania: Ministerstwo Infrastruktury, katalog z gov.pl, wersja 072026"
    )


def test_attribution_is_readable_without_signing_in():
    """A line only logged-in people can read is not an attribution."""

    QuestionCatalogRelease.objects.create(
        version="2026-07",
        status=CatalogReleaseStatus.PUBLISHED,
    )

    response = APIClient().get(ATTRIBUTION_URL)

    assert response.status_code == 200


def test_no_published_release_answers_404_rather_than_an_invented_version():
    response = APIClient().get(ATTRIBUTION_URL)

    assert response.status_code == 404
    assert response.data["codes"] == "theory_catalog_not_published"


def test_version_is_shown_the_way_the_ministry_names_its_files():
    assert format_catalog_version("2026-07") == "072026"
    assert format_catalog_version("2027-01") == "012027"
