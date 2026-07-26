"""L26-TEO-02 — the student's theory practice as a signal for the school.

The theory account is global and the practice is the student's own. The school
sees it because it trains them, never because the account exists, and nothing it
contains moves a statutory readiness flag.
"""

from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseRequirementStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.theory.models import ExamSession, ExamSessionStatus, LicenseCategory
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

PRACTICE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/theory-practice/"


def _manager_client(school, slug):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"practice-{slug}-{school.pk}@example.com"),
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client


def _enrollment(school, slug):
    enrollment = CourseEnrollment.objects.create(
        user=create_user(f"practice-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment)
    return enrollment


def _finished_session(user, *, pass_score=68, max_score=74):
    category, _ = LicenseCategory.objects.get_or_create(code="B", defaults={"name": "B"})
    return ExamSession.objects.create(
        user=user,
        license_category=category,
        status=ExamSessionStatus.FINISHED,
        finished_at=timezone.now(),
        pass_score=pass_score,
        max_score=max_score,
    )


def test_the_school_sees_the_students_finished_attempts():
    school = create_school("OSK Teoria Sygnal")
    client = _manager_client(school, "a")
    enrollment = _enrollment(school, "a")
    _finished_session(enrollment.user)

    response = client.get(PRACTICE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.status_code == 200
    assert response.data["attemptCount"] == 1
    # The whole point of the task: a signal, never statutory readiness.
    assert response.data["isFormalReadiness"] is False


def test_practice_never_moves_the_statutory_readiness_flags():
    school = create_school("OSK Teoria Bez Mutacji")
    client = _manager_client(school, "b")
    enrollment = _enrollment(school, "b")
    _finished_session(enrollment.user)

    client.get(PRACTICE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert status.theory_completed is False
    assert status.internal_theory_exam_passed is False


def test_a_school_cannot_read_practice_of_someone_it_does_not_train():
    """The account is global; the permission is not."""
    school = create_school("OSK Teoria Nasza")
    other = create_school("OSK Teoria Obca")
    client = _manager_client(school, "c")
    foreign = _enrollment(other, "c")
    _finished_session(foreign.user)

    response = client.get(PRACTICE_URL.format(uuid=school.uuid, enrollment=foreign.uuid))

    assert response.status_code == 404


def test_a_student_who_never_practised_reports_an_empty_signal():
    school = create_school("OSK Teoria Pusto")
    client = _manager_client(school, "d")
    enrollment = _enrollment(school, "d")

    response = client.get(PRACTICE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["attemptCount"] == 0
    assert response.data["lastAttemptAt"] is None
