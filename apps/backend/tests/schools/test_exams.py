from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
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


def test_school_staff_can_not_manage_state_exams():
    manager = create_user("word-school-manager@example.com")
    student = create_user("word-school-student@example.com")
    school = create_school("OSK Bez WORD")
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

    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": CourseExamKind.STATE,
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.SCHEDULED,
            "scheduledAt": "2026-07-01T10:30:00Z",
        },
        format="json",
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
    )
    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"status": CourseExamStatus.CANCELLED},
        format="json",
    )

    assert create_response.status_code == 400
    assert update_response.status_code == 400
    assert (
        CourseExam.objects.filter(
            enrollment=enrollment,
            kind=CourseExamKind.STATE,
        ).count()
        == 1
    )
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.SCHEDULED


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


def test_practical_exam_attempts_summary_uses_state_practical_results_only():
    manager = create_user("attempt-manager@example.com")
    student = create_user("attempt-student@example.com", first_name="Anna", last_name="WORD")
    school = create_school("OSK Zdawalnosc")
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
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        practice_passed=False,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/practical-exam-attempts/",
    )

    assert response.status_code == 200
    assert response.data["summary"] == {
        "passRate": 50,
        "totalAttempts": 3,
        "countedAttempts": 2,
        "passedAttempts": 1,
        "failedAttempts": 1,
        "scheduledAttempts": 1,
        "cancelledAttempts": 0,
    }
    assert response.data["items"][0]["examKind"] == CourseExamKind.STATE
    assert response.data["items"][0]["examType"] == CourseExamType.PRACTICAL


def test_state_practical_exam_result_can_not_be_set_through_school_or_student_api():
    manager = create_user("word-result-manager@example.com")
    student = create_user("word-result-student@example.com")
    school = create_school("OSK Wynik WORD")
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
    school_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": CourseExamKind.STATE,
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
        },
        format="json",
    )

    client.force_authenticate(user=student)
    student_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.FAILED,
        },
        format="json",
    )

    assert school_response.status_code == 400
    assert student_response.status_code == 400
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 0


def test_student_cannot_add_exam_to_inactive_own_enrollment():
    student = create_user("exam-inactive-own-student@example.com")
    school = create_school("OSK Nieaktywny Student")
    inactive_enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="COMPLETED",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{inactive_enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
        },
        format="json",
    )

    assert response.status_code == 404
    assert CourseExam.objects.filter(enrollment=inactive_enrollment).count() == 0
