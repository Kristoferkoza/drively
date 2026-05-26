from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.constants import MANAGER_WORK_PERMISSIONS
from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    SchoolStaffMembership,
)
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_school_course_exams_can_be_managed_and_sync_readiness():
    manager = create_user("exam-manager@example.com")
    student = create_user("exam-student@example.com", first_name="Jan", last_name="Egzamin")
    school = create_school("OSK Egzaminy")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "theoryPoints": 72,
            "resultNote": "Dobry wynik egzaminu wewnętrznego.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == "INTERNAL"
    assert response.data["examType"] == "THEORY"
    assert response.data["status"] == "PASSED"
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 1

    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.internal_theory_exam_passed is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    ).exists()

    list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {"status": "PASSED"},
    )

    assert list_response.status_code == 200
    assert list_response.data["totalCount"] == 1
    assert list_response.data["passedCount"] == 1
    assert list_response.data["items"][0]["studentName"] == "Jan Egzamin"

def test_student_can_add_state_exam_date_to_own_course():
    student = create_user("word-student@example.com")
    school = create_school("OSK WORD")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
            "resultNote": "Termin wpisany przez kursanta.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == CourseExamKind.STATE
    assert response.data["examType"] == CourseExamType.PRACTICAL

    exam = CourseExam.objects.get(enrollment=enrollment)
    assert exam.kind == CourseExamKind.STATE
    assert exam.status == CourseExamStatus.SCHEDULED
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_SCHEDULED,
    ).exists()

    forbidden_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "PASSED",
        },
        format="json",
    )

    assert forbidden_response.status_code == 400
