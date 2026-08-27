from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.licensing.services import (
    ExistingLicenseInfo,
    build_eligibility,
    get_first_aid_required_hours,
)
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    ("category_code", "expected_hours"),
    [
        ("AM", 1),  # Dz.U. 2016 poz. 1584 lit. e adds a 6th hour, 5 base + 1 first aid
        ("A1", 4),
        ("A2", 4),
        ("A", 4),
        ("B1", 4),
        ("B", 4),
        ("T", 4),
        ("TRAM", 4),
        ("C1", 0),  # recognised from cat. B, § 5 ust. 4
        ("C", 0),
        ("D1", 0),
        ("D", 0),
        ("B+E", 0),  # no statutory theory minimum at all (§ 9 ust. 1 pkt 1)
        ("C1+E", 0),
        ("C+E", 0),
        ("D1+E", 0),
        ("D+E", 0),
    ],
)
def test_get_first_aid_required_hours_matches_the_training_hours_regulation(
    category_code, expected_hours
):
    assert get_first_aid_required_hours(category_code) == expected_hours


def test_get_first_aid_required_hours_defaults_to_zero_for_an_unknown_code():
    assert get_first_aid_required_hours("NIEZNANA") == 0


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


def test_category_b_underage_restriction_note_covers_the_chaperone_and_transport_bans():
    # art. 8a(1)(2) requires a chaperone passenger for the first 6 months, and
    # art. 91(5) bans carrying minors without one and commercial transport -
    # the original note only mentioned the territorial restriction.
    category = LicenseCategory.objects.get(code="B")

    assert "6 miesięcy" in category.underage_restriction_note
    assert "art. 91 ust. 5" in category.underage_restriction_note
    assert len(category.underage_restriction_note) <= 255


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

    user = create_user(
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
    # Integrated/combined courses (e.g. the seeded "Kurs zintegrowany C+E do C")
    # allow training for category C+E to start before category C is obtained.
    # Holding category C is a condition for OBTAINING the license / sitting the
    # state exam, not for starting the course.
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
    # The same rule applies to every "vehicle combination" (+E) category, not
    # only C+E - hence the set is extended to D+E/D1+E/C1+E.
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
    # Holding the required base category unlocks obtaining the license.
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
