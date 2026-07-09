from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.licensing.services import ExistingLicenseInfo, build_eligibility

pytestmark = pytest.mark.django_db


def test_category_b_uses_2026_minimum_age_and_three_month_course_window():
    category = LicenseCategory.objects.get(code="B")

    eligibility = build_eligibility(
        category,
        date(2009, 8, 1),
        today=date(2026, 5, 1),
    )

    assert eligibility["minAgeYears"] == 17
    assert eligibility["licenseAgeDate"] == date(2026, 8, 1)
    assert eligibility["eligibleFrom"] == date(2026, 5, 1)
    assert eligibility["canStartCourse"] is True
    assert eligibility["canObtainLicense"] is False
    assert eligibility["requiresGuardianConsent"] is True
    assert eligibility["status"] == "CAN_START_WITH_GUARDIAN_CONSENT"


def test_category_a_can_use_lower_age_when_a2_has_been_held_for_two_years():
    category = LicenseCategory.objects.get(code="A")
    client = APIClient()

    response = client.get(
        "/api/v1/licensing/categories/A/eligibility/",
        {
            "birthDate": "2006-05-21",
            "existingCategory": "A2",
            "existingIssuedAt": "2024-05-20",
        },
    )

    assert response.status_code == 200
    assert response.data["minAgeYears"] == 20
    assert response.data["canObtainLicense"] is True
    assert category.alternative_requires_existing_license_category == "A2"


def test_license_categories_endpoint_uses_authenticated_user_birth_date():
    from django.contrib.auth import get_user_model

    user = get_user_model().objects.create_user(
        email="student@example.com",
        password="StrongPass123!",
        birth_date=date(2009, 8, 1),
        email_verified_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/licensing/categories/")

    assert response.status_code == 200
    category_b = next(item for item in response.data if item["code"] == "B")
    assert category_b["eligibility"]["minAgeYears"] == 17
    assert "numer PKK" in category_b["eligibility"]["requiredDocuments"]


def test_category_ce_can_start_course_without_holding_category_c():
    # Kursy zintegrowane/laczone (np. seedowany "Kurs zintegrowany C+E do C")
    # pozwalaja rozpoczac szkolenie na kat. C+E przed uzyskaniem kat. C.
    # Posiadanie kat. C jest warunkiem UZYSKANIA uprawnien / przystapienia do
    # egzaminu panstwowego, a nie rozpoczecia kursu.
    category = LicenseCategory.objects.get(code="C+E")

    eligibility = build_eligibility(
        category,
        date(2000, 1, 1),
        today=date(2026, 1, 1),
    )

    assert eligibility["canStartCourse"] is True
    assert eligibility["canObtainLicense"] is False
    assert eligibility["status"] == "CAN_START_COURSE"
    assert eligibility["requiresExistingLicenseCategory"] == "C"
    assert any("nie blokuje rozpoczęcia szkolenia" in note for note in eligibility["legalNotes"])


def test_category_de_can_start_course_without_holding_category_d():
    # Ta sama regula dotyczy wszystkich kategorii "zespolu pojazdow" (+E), nie
    # tylko C+E - stad rozszerzenie zbioru na D+E/D1+E/C1+E.
    category = LicenseCategory.objects.get(code="D+E")

    eligibility = build_eligibility(
        category,
        date(2000, 1, 1),
        today=date(2026, 1, 1),
    )

    assert eligibility["canStartCourse"] is True
    assert eligibility["canObtainLicense"] is False
    assert eligibility["status"] == "CAN_START_COURSE"
    assert eligibility["requiresExistingLicenseCategory"] == "D"


def test_category_ce_can_obtain_license_when_category_c_is_held():
    # Posiadanie wymaganej kategorii bazowej odblokowuje uzyskanie uprawnien.
    category = LicenseCategory.objects.get(code="C+E")

    eligibility = build_eligibility(
        category,
        date(2000, 1, 1),
        today=date(2026, 1, 1),
        existing_license=ExistingLicenseInfo(category="C"),
    )

    assert eligibility["canStartCourse"] is True
    assert eligibility["canObtainLicense"] is True
    assert eligibility["status"] == "CAN_OBTAIN_LICENSE"
