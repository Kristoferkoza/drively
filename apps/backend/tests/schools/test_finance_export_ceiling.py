"""L26-ABAC-03 slice 2: the export ceiling.

Never export a field the subject could not read on screen. The finance CSV is
the case that makes the rule concrete: the endpoint is finance-gated, but the
first two columns are a student's name and e-mail. Being granted the books is
not being granted the address book.
"""

from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

FINANCE_ONLY = {**EMPTY_WORK_PERMISSIONS, "canViewFinances": True}


@pytest.fixture
def school_with_student():
    school = create_school("OSK Pulap Eksportu")
    student = create_user("export-student@example.com", first_name="Lena", last_name="Kursantka")
    CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=320000,
    )
    return school


def _export(school, permissions, email):
    member = create_user(email)
    SchoolStaffMembership.objects.create(user=member, school=school, permissions=permissions)
    client = APIClient()
    client.force_authenticate(user=member)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/export/")
    assert response.status_code == 200
    return response.content.decode("utf-8")


def test_finance_only_member_exports_money_without_the_address_book(school_with_student):
    csv_text = _export(school_with_student, FINANCE_ONLY, "export-finance@example.com")

    assert "320000" in csv_text
    assert "Lena" not in csv_text
    assert "export-student@example.com" not in csv_text
    # Redacted, not dropped: a shifting column count would break every consumer.
    assert csv_text.count(",") // max(csv_text.count("\n") - 1, 1) >= 11


def test_office_standing_exports_the_personal_columns_too(school_with_student):
    csv_text = _export(school_with_student, MANAGER_WORK_PERMISSIONS, "export-manager@example.com")

    assert "Lena" in csv_text
    assert "export-student@example.com" in csv_text
