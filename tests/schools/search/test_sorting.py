import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
)

pytestmark = pytest.mark.django_db


def test_public_school_search_filters_and_sorts_by_distance():
    category_b = LicenseCategory.objects.get(code="B")
    nearby_school = DrivingSchool.objects.create(
        name="OSK Blisko",
        city="Warszawa",
        street="ul. Bliska 1",
        email="blisko@example.com",
        phone="+48 123 123 123",
        latitude="52.229700",
        longitude="21.013200",
        rating=4.6,
        pass_rate=72,
        is_registry_verified=True,
    )
    far_school = DrivingSchool.objects.create(
        name="OSK Daleko",
        city="Warszawa",
        street="ul. Daleka 1",
        email="daleko@example.com",
        phone="+48 123 123 123",
        latitude="52.400600",
        longitude="20.926200",
        rating=4.9,
        pass_rate=80,
        is_registry_verified=True,
    )
    no_location_school = DrivingSchool.objects.create(
        name="OSK Bez lokalizacji",
        city="Warszawa",
        street="ul. Nieznana 1",
        email="bez-lokalizacji@example.com",
        phone="+48 123 123 123",
        rating=5.0,
        pass_rate=90,
        is_registry_verified=True,
    )
    for school in [nearby_school, far_school, no_location_school]:
        SchoolCourseOffer.objects.create(
            school=school,
            category=category_b,
            base_price=3900,
        )

    response = APIClient().get(
        "/api/v1/schools/search/",
        {
            "kategoria": "B",
            "latitude": "52.229700",
            "longitude": "21.013200",
            "radiusKm": "10",
            "sortowanie": "distance",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(nearby_school.uuid)
    assert response.data["items"][0]["distanceKm"] == 0
    assert response.data["items"][0]["location"] == {
        "latitude": 52.2297,
        "longitude": 21.0132,
        "googleMapsUrl": (
            "https://www.google.com/maps/search/?api=1&query=52.229700,21.013200"
        ),
    }


def test_public_school_search_paginates_results_without_losing_total_count():
    category_b = LicenseCategory.objects.get(code="B")
    school_names = ["OSK Alfa", "OSK Bravo", "OSK Charlie"]

    for name in school_names:
        school = DrivingSchool.objects.create(
            name=name,
            city="Warszawa",
            email=f"{name.lower().replace(' ', '.')}@example.com",
            phone="+48 123 123 123",
            rating=4.8,
            pass_rate=70,
            is_registry_verified=True,
        )
        SchoolCourseOffer.objects.create(
            school=school,
            category=category_b,
            base_price=3900,
        )

    response = APIClient().get(
        "/api/v1/schools/search/",
        {"kategoria": "B", "limit": "1", "offset": "1"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 3
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["name"] == "OSK Bravo"
