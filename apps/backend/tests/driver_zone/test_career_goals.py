import pytest

from apps.driver_zone.models import DriverZoneCareerGoal
from tests.driver_zone.helpers import authenticated_client

pytestmark = pytest.mark.django_db


def test_driver_zone_career_goals_returns_only_active_items_ordered():
    heavy_transport = DriverZoneCareerGoal.objects.create(
        slug="transport-ce",
        title="Transport C+E",
        description="Praca na zestawach w transporcie międzynarodowym.",
        license_categories=["C", "C+E"],
        required_qualifications=["Kod 95", "Karta kierowcy"],
        required_documents=["Prawo jazdy", "Karta kierowcy"],
        medical_requirements=["Badanie lekarskie", "Badanie psychologiczne"],
        suggested_steps=["Zrób C", "Zrób C+E", "Wyrób kartę kierowcy"],
        estimated_timeline="Najdłuższa ścieżka wejścia.",
        cost_level="HIGH",
        job_offer_type="DRIVER_CATEGORY_CE",
        material_search_tag="tachograf",
        order=20,
    )
    delivery = DriverZoneCareerGoal.objects.create(
        slug="dostawy",
        title="Dostawy miejskie",
        description="Pierwsza praca za kierownicą kat. B.",
        license_categories=["B"],
        required_qualifications=["Prawo jazdy kat. B"],
        required_documents=["Prawo jazdy"],
        medical_requirements=["Wymagania pracodawcy"],
        suggested_steps=["Sprawdź oferty dla początkujących"],
        estimated_timeline="Szybki start po uzyskaniu prawa jazdy.",
        cost_level="LOW",
        job_offer_type="DELIVERY_DRIVER",
        material_search_tag="pierwsza-praca-kierowcy",
        order=10,
    )
    DriverZoneCareerGoal.objects.create(
        slug="archiwum",
        title="Nieaktywny cel",
        description="Nie powinien być widoczny w API.",
        is_active=False,
        order=1,
    )
    client = authenticated_client()

    response = client.get("/api/v1/driver-zone/career-goals/")

    assert response.status_code == 200
    assert [item["slug"] for item in response.data["items"]] == [
        "dostawy",
        "transport-ce",
    ]
    assert response.data["items"][0]["uuid"] == str(delivery.uuid)
    assert response.data["items"][1] == {
        "uuid": str(heavy_transport.uuid),
        "slug": "transport-ce",
        "title": "Transport C+E",
        "description": "Praca na zestawach w transporcie międzynarodowym.",
        "licenseCategories": ["C", "C+E"],
        "requiredQualifications": ["Kod 95", "Karta kierowcy"],
        "requiredDocuments": ["Prawo jazdy", "Karta kierowcy"],
        "medicalRequirements": ["Badanie lekarskie", "Badanie psychologiczne"],
        "suggestedSteps": ["Zrób C", "Zrób C+E", "Wyrób kartę kierowcy"],
        "estimatedTimeline": "Najdłuższa ścieżka wejścia.",
        "costLevel": "HIGH",
        "jobOfferType": "DRIVER_CATEGORY_CE",
        "materialSearchTag": "tachograf",
        "updatedAt": response.data["items"][1]["updatedAt"],
    }


def test_driver_zone_career_goals_require_authentication():
    client = authenticated_client()
    client.force_authenticate(user=None)

    response = client.get("/api/v1/driver-zone/career-goals/")

    assert response.status_code == 401
