from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseRequirementStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_my_course_readiness_marks_missing_documents_and_lessons():
    # Age is computed against the real current day (readiness -> build_eligibility
    # uses timezone.localdate()), so the birth date must be relative to keep the
    # candidate always <18 and guardianConsentRequired stably True. The previously
    # hardcoded date 2008-07-01 stopped being <18 as time passed (time-bomb).
    today = timezone.localdate()
    minor_birth_date = date(today.year - 17, 1, 15)
    user = create_user("readiness-student@example.com", birth_date=minor_birth_date)
    school = create_school("OSK Readiness")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=30,
        theory_required=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=12,
        practice_required=30,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    assert response.data["status"] == "MISSING_DOCUMENTS"
    assert response.data["guardianConsentRequired"] is True
    assert response.data["theoryExamReady"] is False
    assert response.data["practicalExamReady"] is False
    assert response.data["manual"]["internalExamRequired"] is True
    assert {item["key"]: item["status"] for item in response.data["items"]}["practice"] == "MISSING"


def test_staff_can_update_course_readiness_and_documents():
    manager = create_user("readiness-manager@example.com")
    student = create_user("readiness-managed-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Readiness Staff")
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
        theory_done=30,
        theory_required=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=30,
        practice_required=30,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {
            "pkkNumber": "PKK-123456",
            "pkkCompleted": True,
            "medicalCertificateCompleted": True,
            "guardianConsentCompleted": False,
            "theoryCompleted": True,
            "firstAidCompleted": True,
            "internalTheoryExamPassed": True,
            "internalPracticalExamPassed": True,
            "notes": "Kursant gotowy do egzaminu praktycznego.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "READY_FOR_PRACTICAL_EXAM"
    assert response.data["practicalExamReady"] is True
    assert response.data["pkkNumber"] == "PKK-123456"
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.updated_by == manager
    assert requirement_status.pkk_completed is True
    assert (
        CourseDocument.objects.get(
            enrollment=enrollment,
            type=CourseDocumentType.PKK,
        ).status
        == CourseDocumentStatus.ACCEPTED
    )


def test_staff_readiness_update_requires_student_management_permission():
    user = create_user("readiness-viewer@example.com")
    student = create_user("readiness-viewed-student@example.com")
    school = create_school("OSK Readiness No Manage")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStudents": True},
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
    client.force_authenticate(user=user)

    get_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    )
    patch_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {"pkkCompleted": True},
        format="json",
    )

    assert get_response.status_code == 200
    assert patch_response.status_code == 403
