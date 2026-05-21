import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolVehicle,
)

pytestmark = pytest.mark.django_db


def test_public_school_search_returns_only_active_offers_for_requested_category():
    category_b = LicenseCategory.objects.get(code="B")
    category_a = LicenseCategory.objects.get(code="A")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        street="ul. Testowa 1",
        email="kontakt@example.com",
        phone="+48 123 123 123",
        rating=4.8,
        pass_rate=72,
        registry_number="OSK/123/2026",
        registry_authority="Prezydent m.st. Warszawy",
        registry_verified_at=timezone.now(),
        is_registry_verified=True,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        base_price=4900,
        is_active=False,
    )

    response = APIClient().get("/api/v1/schools/search/", {"kategoria": "B"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["categories"] == ["B"]
    assert response.data["items"][0]["isRegistryVerified"] is True


def test_course_offer_detail_includes_legal_requirements_and_school_assets():
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        email="kontakt@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )
    SchoolInstructor.objects.create(
        school=school,
        name="Anna Instruktor",
        categories=["B"],
        rating=4.9,
    )
    SchoolVehicle.objects.create(
        school=school,
        brand="Toyota",
        model="Yaris",
        year=2025,
        license_category=category_b,
    )

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert response.data["category"] == "B"
    assert response.data["requirements"]["minAgeYears"] == 17
    assert response.data["requirements"]["requiresMedicalCertificate"] is True
    assert response.data["instructors"][0]["name"] == "Anna Instruktor"
