"""L26-LEX-04 — the reports a school owes the starosta.

Art. 27 ust. 1: the list of participants with the date of the first class
(pkt 1) and the date of an internal exam three days ahead (pkt 3). The product
generates the document; the school files it — the same decision as PKK.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    SchoolStaffMembership,
    TheorySession,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

PARTICIPANTS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/participants/"
EXAMS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/internal-exams/"


def _school_with_manager(name):
    school = create_school(name)
    user = create_user(f"authority-{school.pk}@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=user)
    return school, client


def _enrollment(school, slug, last_name="Kursant", status="ACTIVE"):
    return CourseEnrollment.objects.create(
        user=create_user(f"authority-student-{slug}@example.com", last_name=last_name),
        school=school,
        category="B",
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
    )


def test_the_participants_report_lists_active_students_and_the_first_class():
    school, client = _school_with_manager("OSK Starosta Lista")
    _enrollment(school, "a", "Abacki")
    _enrollment(school, "b", "Babacki")
    _enrollment(school, "inactive", "Nieaktywny", status="INACTIVE")
    starts_at = timezone.now() + timedelta(days=2)
    TheorySession.objects.create(
        school=school,
        topic="Zajęcia wprowadzające",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    names = [row["fullName"] for row in response.data["participants"]]
    assert len(names) == 2
    assert all("Nieaktywny" not in name for name in names)
    assert response.data["firstSession"]["topic"] == "Zajęcia wprowadzające"
    assert response.data["legalBasis"].startswith("art. 27 ust. 1 pkt 1")


def test_the_participants_report_says_when_no_class_is_planned():
    """A school that has not scheduled theory yet gets an honest empty field
    rather than an invented date."""
    school, client = _school_with_manager("OSK Starosta Bez Zajec")
    _enrollment(school, "a")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["firstSession"] is None


def test_the_exam_report_lists_upcoming_internal_exams_only():
    school, client = _school_with_manager("OSK Starosta Egzaminy")
    enrollment = _enrollment(school, "a", "Egzaminowany")
    upcoming = timezone.now() + timedelta(days=4)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=upcoming,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=upcoming,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        scheduled_at=timezone.now() - timedelta(days=3),
    )

    response = client.get(EXAMS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert len(response.data["exams"]) == 1
    assert response.data["exams"][0]["category"] == "B"
    assert response.data["legalBasis"].startswith("art. 27 ust. 1 pkt 3")


def test_the_reports_name_their_layout_version_and_claim_no_compliance():
    school, client = _school_with_manager("OSK Starosta Wzor")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert "układ roboczy" in response.data["reportVersion"]
    assert "zgodny" not in response.data["reportVersion"]


def test_a_school_outsider_gets_nothing():
    school, _ = _school_with_manager("OSK Starosta Obca")
    outsider = create_user("authority-outsider@example.com")
    client = APIClient()
    client.force_authenticate(user=outsider)

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 404
