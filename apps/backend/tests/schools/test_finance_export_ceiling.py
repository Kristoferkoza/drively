"""L26-ABAC-03 slice 2: the export ceiling.

Never export a field the subject could not read on screen. The finance CSV is
the case that makes the rule concrete: the endpoint is finance-gated, but the
first two columns are a student's name and e-mail. Being granted the books is
not being granted the address book.
"""

import csv
import io
from datetime import date

import pytest

from apps.schools.models import CourseEnrollment
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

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
    # The export is finance-gated; the scope decides how many rows land in it,
    # and this file is about which *columns* survive, so give it the school.
    create_membership(
        member,
        school,
        permissions,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    client = authenticated_client(member)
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


def test_finance_export_neutralizes_a_formula_in_a_student_name(school_with_student):
    """CWE-1236: a student controls their own name, so a name beginning with a
    formula trigger must be quoted in the export a spreadsheet opens, never left
    as live code."""
    attacker = create_user(
        "csv-attacker@example.com",
        first_name='=HYPERLINK("http://evil.example")',
        last_name="X",
    )
    CourseEnrollment.objects.create(
        user=attacker,
        school=school_with_student,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 2, 1),
        total_price=100000,
    )

    csv_text = _export(school_with_student, MANAGER_WORK_PERMISSIONS, "export-mgr2@example.com")

    rows = list(csv.reader(io.StringIO(csv_text)))
    name_cell = next(row[0] for row in rows[1:] if "HYPERLINK" in row[0])
    assert name_cell.startswith("'")  # neutralized
    assert not name_cell.startswith("=")  # never a live formula
