from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import CourseExam, CourseExamStatus
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _internal_exam_office(prefix):
    manager = create_user(f"{prefix}-manager@example.com")
    school = create_school(f"OSK {prefix}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user(f"{prefix}-student@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/exams/"

    def post(*, days_from_now=-2, **fields):
        return client.post(
            url,
            {
                "enrollmentUuid": str(enrollment.uuid),
                "examKind": "INTERNAL",
                "examinerUuid": str(manager.uuid),
                "examType": "THEORY",
                "scheduledAt": (timezone.now() + timedelta(days=days_from_now)).isoformat(),
                **fields,
            },
            format="json",
        )

    return client, url, enrollment, post


def test_an_internal_theory_exam_passed_below_the_pass_mark_is_rejected():
    _, _, enrollment, post = _internal_exam_office("passed-low")

    response = post(status="PASSED", theoryPoints=10)

    assert response.status_code == 400
    assert response.data["codes"] == {"theoryPoints": ["theory_points_contradict_status"]}
    assert "68 z 74" in response.data["theoryPoints"][0]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_an_internal_theory_exam_failed_at_full_points_is_rejected():
    _, _, enrollment, post = _internal_exam_office("failed-full")

    response = post(status="FAILED", theoryPoints=74)

    assert response.status_code == 400
    assert response.data["codes"] == {"theoryPoints": ["theory_points_contradict_status"]}
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_an_internal_theory_exam_passes_exactly_at_the_pass_mark():
    _, _, _, post = _internal_exam_office("pass-mark")

    assert post(status="PASSED", theoryPoints=68).status_code == 201
    assert post(status="FAILED", theoryPoints=67, days_from_now=-1).status_code == 201


def test_an_internal_exam_result_before_its_term_is_rejected():
    client, url, enrollment, post = _internal_exam_office("before-term")

    created = post(status="PASSED", theoryPoints=72, days_from_now=3)
    assert created.status_code == 400
    assert created.data["codes"] == {"scheduledAt": ["result_before_term"]}
    assert "po terminie" in created.data["scheduledAt"][0]

    scheduled = post(days_from_now=3)
    assert scheduled.status_code == 201
    exam = CourseExam.objects.get(enrollment=enrollment)
    updated = client.patch(f"{url}{exam.uuid}/", {"status": "FAILED"}, format="json")

    assert updated.status_code == 400
    assert updated.data["codes"] == {"scheduledAt": ["result_before_term"]}
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.SCHEDULED


def test_an_internal_practical_exam_result_before_its_term_is_rejected():
    _, _, enrollment, post = _internal_exam_office("practical-before-term")

    response = post(examType="PRACTICAL", status="PASSED", days_from_now=1)

    assert response.status_code == 400
    assert response.data["codes"] == {"scheduledAt": ["result_before_term"]}
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()
