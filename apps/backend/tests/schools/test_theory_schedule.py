"""L26-TEO-03 — the per-course theory schedule as a document.

Art. 27 ust. 1 pkt 2a: for each course the school keeps a schedule of theory
classes with their dates, place and start/end hours. It is derived from the
attendance record, so the plan and the register cannot contradict each other.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    SchoolStaffMembership,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

SCHEDULE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/theory-schedule/"


def _manager_client(school):
    user = create_user(f"schedule-manager-{school.pk}@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _enrollment(school, slug="a"):
    return CourseEnrollment.objects.create(
        user=create_user(f"schedule-student-{slug}@example.com", first_name="Lena", last_name="K"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def _session(school, *, days_ahead, topic, hours=2):
    starts_at = timezone.now() + timedelta(days=days_ahead)
    return TheorySession.objects.create(
        school=school,
        topic=topic,
        location="Sala 2, ul. Prosta 5",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=hours),
    )


def test_the_schedule_lists_every_class_the_student_was_marked_at():
    school = create_school("OSK Harmonogram")
    enrollment = _enrollment(school)
    first = _session(school, days_ahead=1, topic="Znaki drogowe")
    second = _session(school, days_ahead=3, topic="Pierwsza pomoc", hours=3)
    TheoryAttendance.objects.create(
        session=first, enrollment=enrollment, status=TheoryAttendanceStatus.PRESENT
    )
    TheoryAttendance.objects.create(
        session=second, enrollment=enrollment, status=TheoryAttendanceStatus.ABSENT
    )

    response = _manager_client(school).get(
        SCHEDULE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert response.status_code == 200
    entries = response.data["entries"]
    assert [entry["topic"] for entry in entries] == ["Znaki drogowe", "Pierwsza pomoc"]
    assert entries[0]["location"] == "Sala 2, ul. Prosta 5"
    assert entries[1]["durationMinutes"] == 180
    assert entries[1]["status"] == "ABSENT"


def test_the_summary_reports_attendance_without_judging_it():
    """The 80% statutory gate lives with the certificate (DOC-07); the schedule
    only says what happened."""
    school = create_school("OSK Harmonogram Frekwencja")
    enrollment = _enrollment(school)
    for index in range(4):
        session = _session(school, days_ahead=index + 1, topic=f"Zajęcia {index}")
        TheoryAttendance.objects.create(
            session=session,
            enrollment=enrollment,
            status=(TheoryAttendanceStatus.PRESENT if index < 3 else TheoryAttendanceStatus.ABSENT),
        )

    response = _manager_client(school).get(
        SCHEDULE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    summary = response.data["summary"]
    assert summary["totalCount"] == 4
    assert summary["presentCount"] == 3
    assert summary["attendancePercent"] == 75
    assert summary["totalMinutes"] == 480


def test_a_course_without_classes_returns_an_empty_schedule():
    school = create_school("OSK Harmonogram Pusty")
    enrollment = _enrollment(school)

    response = _manager_client(school).get(
        SCHEDULE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert response.status_code == 200
    assert response.data["entries"] == []
    assert response.data["summary"]["attendancePercent"] == 0


def test_the_document_names_its_template_version_and_never_claims_compliance():
    school = create_school("OSK Harmonogram Wzor")
    enrollment = _enrollment(school)

    response = _manager_client(school).get(
        SCHEDULE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    assert "układ roboczy" in response.data["templateVersion"]
    assert "zgodny" not in response.data["templateVersion"]


def test_an_instructor_cannot_read_the_schedule_of_a_student_they_do_not_teach():
    school = create_school("OSK Harmonogram Scope")
    enrollment = _enrollment(school)
    instructor_user = create_user("schedule-instructor@example.com")
    SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.get(SCHEDULE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 404
