import pytest

from apps.driver_zone.models import DriverZoneExamMistake
from tests.driver_zone.helpers import authenticated_client

pytestmark = pytest.mark.django_db


def test_driver_zone_exam_mistakes_returns_only_active_items_ordered():
    roundabouts = DriverZoneExamMistake.objects.create(
        slug="ronda",
        title="Niepewność na rondach",
        description="Problem z wyborem pasa i oceną pierwszeństwa.",
        recommended_action="Przećwicz wybór pasa przed wjazdem na rondo.",
        material_search_tag="ronda",
        license_category="B",
        city="Warszawa",
        severity="MEDIUM",
        order=20,
    )
    observation = DriverZoneExamMistake.objects.create(
        slug="obserwacja",
        title="Zbyt późna obserwacja",
        description="Sprawdzenie lusterka dopiero w trakcie manewru.",
        recommended_action="Zaplanuj lusterko i martwe pole przed manewrem.",
        material_search_tag="egzamin-praktyczny",
        license_category="B",
        severity="HIGH",
        order=10,
    )
    DriverZoneExamMistake.objects.create(
        slug="archiwum",
        title="Nieaktywny błąd",
        description="Nie powinien być widoczny w API.",
        is_active=False,
        order=1,
    )
    client = authenticated_client()

    response = client.get("/api/v1/driver-zone/exam-mistakes/")

    assert response.status_code == 200
    assert [item["slug"] for item in response.data["items"]] == [
        "obserwacja",
        "ronda",
    ]
    assert response.data["items"][0]["uuid"] == str(observation.uuid)
    assert response.data["items"][1] == {
        "uuid": str(roundabouts.uuid),
        "slug": "ronda",
        "title": "Niepewność na rondach",
        "description": "Problem z wyborem pasa i oceną pierwszeństwa.",
        "recommendedAction": "Przećwicz wybór pasa przed wjazdem na rondo.",
        "materialSearchTag": "ronda",
        "licenseCategory": "B",
        "city": "Warszawa",
        "severity": "MEDIUM",
        "updatedAt": response.data["items"][1]["updatedAt"],
    }


def test_driver_zone_exam_mistakes_are_readable_without_an_account():
    # Reversed by the owner's ruling of 2026-08-01 (decision A3, L26-DZ-04):
    # this used to assert 401. These are the mistakes examiners record most
    # often, not the reader's own, and the exam guide is now a public page.
    client = authenticated_client()
    client.force_authenticate(user=None)

    response = client.get("/api/v1/driver-zone/exam-mistakes/")

    assert response.status_code == 200
