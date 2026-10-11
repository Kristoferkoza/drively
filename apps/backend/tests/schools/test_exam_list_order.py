"""The exam list opens on what the office works on, and its counters do not repeat each other."""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _exam(school, enrollment, *, status, days_from_now):
    return CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=status,
        scheduled_at=timezone.now() + timedelta(days=days_from_now),
    )


def test_the_list_opens_on_the_scheduled_then_the_newest_results():
    school = create_school("OSK Kolejność egzaminów")
    manager = create_user("exam-order-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("exam-order-learner@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=120),
    )
    old_pass = _exam(school, enrollment, status=CourseExamStatus.PASSED, days_from_now=-90)
    recent_fail = _exam(school, enrollment, status=CourseExamStatus.FAILED, days_from_now=-5)
    overdue = _exam(school, enrollment, status=CourseExamStatus.SCHEDULED, days_from_now=-2)
    tomorrow = _exam(school, enrollment, status=CourseExamStatus.SCHEDULED, days_from_now=1)
    next_month = _exam(school, enrollment, status=CourseExamStatus.SCHEDULED, days_from_now=30)
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/exams/"

    response = client.get(url)

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(exam.uuid) for exam in (overdue, tomorrow, next_month, recent_fail, old_pass)
    ]
    # "Termin rosnąco" stays a choice, oldest first.
    by_date = client.get(url, {"sortBy": "date-asc"})
    assert by_date.data["items"][0]["uuid"] == str(old_pass.uuid)

    assert response.data["scheduledCount"] == 3
    # Scheduled with the date behind it: the one still waiting for its result.
    assert response.data["toSettleCount"] == 1
    assert "upcomingCount" not in response.data
