"""The learner card's lessons: the next one first, and the reader's own marked."""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import DrivingLessonStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_upcoming_lessons_come_first_nearest_first_and_the_reader_sees_their_own():
    school = create_school("OSK Kolejność Jazd")
    category = get_category("B")
    instructor = create_membership(
        create_user("lessons-order-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    colleague = create_membership(
        create_user("lessons-order-colleague@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    manager = create_user("lessons-order-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("lessons-order-learner@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 9, 1),
        assigned_instructor=instructor,
    )
    now = timezone.now()

    def lesson(days, teacher, status=DrivingLessonStatus.SCHEDULED):
        return create_driving_lesson(
            enrollment=enrollment,
            school=school,
            category=category,
            instructor=teacher,
            status=status,
            starts_at=now + timedelta(days=days),
        )

    older = lesson(-5, colleague, DrivingLessonStatus.COMPLETED)
    later = lesson(3, colleague)
    recent = lesson(-1, instructor, DrivingLessonStatus.COMPLETED)
    nearest = lesson(1, instructor)
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"

    own = authenticated_client(instructor.user).get(url).data["recentLessons"]
    office = authenticated_client(manager).get(url).data["recentLessons"]

    assert [row["uuid"] for row in own] == [
        str(nearest.uuid),
        str(later.uuid),
        str(recent.uuid),
        str(older.uuid),
    ]
    assert [row["isOwnLesson"] for row in own] == [True, False, True, False]
    assert not any(row["isOwnLesson"] for row in office)
