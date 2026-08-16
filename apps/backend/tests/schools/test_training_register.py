"""L26-DOC-08, the training register (książka ewidencji osób szkolonych).

§ 6 of the training regulation has the school keep a register of the people it
trains; § 17 requires the realised hours and the closing date once training ends
or is interrupted. The register is derived from the enrollments rather than
stored separately, so these tests pin what the document reports and who may read
it.
"""

from datetime import date
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseRequirementStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

REGISTER_URL = "/api/v1/schools/memberships/{uuid}/training-register/"


def _staff(school, slug, permissions, **extra):
    return SchoolStaffMembership.objects.create(
        user=create_user(f"register-{slug}@example.com", **extra),
        school=school,
        position=slug,
        permissions=permissions,
        categories=["B"],
    )


def _client(membership):
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client


def _enrollment(school, slug, *, started_at, instructor=None, **extra):
    enrollment = CourseEnrollment.objects.create(
        user=create_user(
            f"register-student-{slug}@example.com",
            first_name="Anna",
            last_name=f"Kursantka {slug}",
            birth_date=date(2004, 5, 17),
        ),
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=started_at,
        theory_done=12,
        practice_done=Decimal("8.50"),
        assigned_instructor=instructor,
        **extra,
    )
    profile = CandidateProfile.objects.create(
        user=enrollment.user,
        category=enrollment.category,
        pkk_number=f"PKK-{slug}",
        status=CandidateProfileStatus.AVAILABLE,
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)
    return enrollment


def test_the_register_carries_the_columns_the_regulation_asks_for():
    school = create_school("OSK Ewidencja")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(
        school,
        "instructor",
        INSTRUCTOR_WORK_PERMISSIONS,
        first_name="Jan",
        last_name="Instruktor",
    )
    instructor.instructor_record_number = "EWI-0001"
    instructor.save(update_fields=["instructor_record_number"])
    _enrollment(school, "a", started_at=date(2026, 3, 1), instructor=instructor)

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    entry = response.data["entries"][0]
    assert entry["ordinal"] == 1
    assert entry["fullName"] == "Anna Kursantka a"
    assert entry["birthDate"] == "2004-05-17"
    assert entry["pkkNumber"] == "PKK-a"
    assert entry["category"] == "B"
    assert entry["startedAt"] == "2026-03-01"
    assert entry["instructorName"] == "Jan Instruktor"
    assert entry["instructorRecordNumber"] == "EWI-0001"
    assert entry["isClosed"] is False


def test_a_closed_course_reports_the_snapshot_not_the_live_counters():
    """§ 17: the register records what was realised by the closing date."""
    school = create_school("OSK Ewidencja Zamkniete")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(
        school,
        "b",
        started_at=date(2026, 2, 1),
        closed_at=timezone.now(),
        closure_reason=CourseClosureReason.INTERRUPTED,
        closed_theory_hours=20,
        closed_practice_hours=Decimal("14.00"),
    )
    # The counters keep moving after closing; the entry must not follow them.
    enrollment.theory_done = 30
    enrollment.practice_done = Decimal("30.00")
    enrollment.save(update_fields=["theory_done", "practice_done"])

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    entry = response.data["entries"][0]
    assert entry["isClosed"] is True
    assert entry["theoryHours"] == 20
    assert Decimal(entry["practiceHours"]) == Decimal("14.00")
    assert entry["closureReason"] == "INTERRUPTED"
    assert entry["closureReasonLabel"]
    assert response.data["summary"] == {
        "totalCount": 1,
        "closedCount": 1,
        "openCount": 0,
    }


def test_the_ordinal_stays_the_same_when_a_single_year_is_selected():
    """A number that moved with a filter would be no number at all."""
    school = create_school("OSK Ewidencja Roczniki")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "c", started_at=date(2025, 6, 1))
    _enrollment(school, "d", started_at=date(2026, 1, 5))
    _enrollment(school, "e", started_at=date(2026, 4, 5))

    full = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))
    narrowed = _client(manager).get(REGISTER_URL.format(uuid=school.uuid), {"rok": "2026"})

    assert [entry["ordinal"] for entry in full.data["entries"]] == [1, 1, 2]
    assert full.data["availableYears"] == [2026, 2025]
    assert narrowed.data["year"] == 2026
    assert [entry["ordinal"] for entry in narrowed.data["entries"]] == [1, 2]
    assert [entry["startedAt"] for entry in narrowed.data["entries"]] == [
        "2026-01-05",
        "2026-04-05",
    ]


def test_the_register_belongs_to_the_school_not_to_an_instructor():
    school = create_school("OSK Ewidencja Uprawnienia")
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(instructor).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_the_register_never_reaches_across_schools():
    school = create_school("OSK Ewidencja Nasza")
    other = create_school("OSK Ewidencja Obca")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "f", started_at=date(2026, 3, 1))
    _enrollment(other, "g", started_at=date(2026, 3, 2))

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert [entry["fullName"] for entry in response.data["entries"]] == ["Anna Kursantka f"]
