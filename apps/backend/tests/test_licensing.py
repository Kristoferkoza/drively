from datetime import date
from importlib import import_module

import pytest
from django.apps import apps as django_apps
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.licensing.services import (
    ExistingLicenseInfo,
    build_eligibility,
    get_first_aid_required_hours,
)
from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.theory.constants import LICENSE_CATEGORY_CODES
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school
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
        ("PT", 4),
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


@pytest.mark.parametrize("category_code", ["A2", "B+E", "C1", "C1+E"])
def test_only_category_b_dropped_to_17_in_2026(category_code):
    # Only category B dropped to 17 (art. 8a); A2, C1 and the others stay at 18 under
    # art. 8(1)(3a), and the under-18 note goes with the age.
    category = LicenseCategory.objects.get(code=category_code)

    assert category.min_age_years == 18
    assert category.allows_underage_license is False
    assert category.underage_restriction_note == ""


def test_a_seventeen_year_old_cannot_obtain_category_c1():
    category = LicenseCategory.objects.get(code="C1")

    eligibility = build_eligibility(
        category,
        date(2009, 8, 1),
        today=date(2026, 10, 1),
    )

    assert eligibility["minAgeYears"] == 18
    assert eligibility["licenseAgeDate"] == date(2027, 8, 1)
    assert eligibility["canObtainLicense"] is False


@pytest.mark.parametrize(
    ("category_code", "expected_lowest_age"),
    [("D", "18 lat"), ("D+E", "18 lat"), ("D1", "18 lat"), ("D1+E", "18 lat")],
)
def test_bus_categories_state_the_professional_age_thresholds_in_force(
    category_code, expected_lowest_age
):
    # art. 9(1) is in force since 3 September 2026, so the note states the
    # thresholds instead of announcing that they may arrive.
    category = LicenseCategory.objects.get(code=category_code)

    assert "art. 9 ust. 1" in category.professional_qualification_note
    assert expected_lowest_age in category.professional_qualification_note
    assert "mogą obowiązywać" not in category.professional_qualification_note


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
    client = authenticated_client(user)

    response = client.get("/api/v1/licensing/categories/")

    assert response.status_code == 200
    category_b = next(item for item in response.data if item["code"] == "B")
    assert category_b["eligibility"]["minAgeYears"] == 17
    assert "numer PKK" in category_b["eligibility"]["requiredDocuments"]


def test_category_ce_can_start_course_without_holding_category_c():
    # Combined courses let C+E training start before category C is held;
    # holding C is a condition for the licence and the state exam, not the course.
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


def test_the_tram_permit_has_the_catalog_code_in_both_category_tables():
    """Migration 0005: licensing follows the code the question catalog fixes."""
    from apps.theory.models import LicenseCategory as TheoryLicenseCategory

    assert LicenseCategory.objects.get(code="PT").name == "Tramwaj"
    assert not LicenseCategory.objects.filter(code="TRAM").exists()
    assert TheoryLicenseCategory.objects.filter(code="PT").exists()


def test_every_theory_category_code_exists_in_the_licensing_table():
    """The drift is a class, not a case: a code the theory module
    learns from the next catalog revision has to exist here too."""
    licensing_codes = set(LicenseCategory.objects.values_list("code", flat=True))

    assert set(LICENSE_CATEGORY_CODES) <= licensing_codes


def test_the_tram_rename_moves_every_stored_code_and_back():
    """Migration 0005 on representative rows: the category table, a column
    that stores the code as text and the JSON list of an instructor's
    categories, in both directions."""
    rename_code = import_module("apps.licensing.migrations.0005_tram_permit_code_pt").rename_code
    school = create_school("OSK Tramwaj")
    instructor = create_user("tramwajarz@example.com")
    membership = create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    membership.categories = ["B", "PT"]
    membership.save(update_fields=["categories"])
    enrollment = create_enrollment(
        user=create_user("motorniczy@example.com"),
        school=school,
        category="PT",
        course_label="Pozwolenie",
        status="ACTIVE",
        started_at=date(2026, 9, 1),
    )

    rename_code(django_apps, "PT", "TRAM")

    assert LicenseCategory.objects.filter(code="TRAM").exists()
    assert not LicenseCategory.objects.filter(code="PT").exists()
    assert CourseEnrollment.objects.get(pk=enrollment.pk).category == "TRAM"
    assert SchoolStaffMembership.objects.get(pk=membership.pk).categories == ["B", "TRAM"]

    rename_code(django_apps, "TRAM", "PT")

    assert LicenseCategory.objects.get(code="PT").name == "Tramwaj"
    assert CourseEnrollment.objects.get(pk=enrollment.pk).category == "PT"
    assert SchoolStaffMembership.objects.get(pk=membership.pk).categories == ["B", "PT"]


def test_categories_expose_the_regulation_minimum_hours(client):
    response = client.get("/api/v1/licensing/categories/")

    by_code = {category["code"]: category for category in response.data}
    assert (by_code["AM"]["minimumTheoryHours"], by_code["AM"]["minimumPracticeHours"]) == (6, 5)
    assert (by_code["B"]["minimumTheoryHours"], by_code["B"]["minimumPracticeHours"]) == (30, 30)
    assert (by_code["C+E"]["minimumTheoryHours"], by_code["C+E"]["minimumPracticeHours"]) == (0, 25)
