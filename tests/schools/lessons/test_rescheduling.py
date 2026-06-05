from datetime import date, timedelta

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_lesson_fixture,
    create_user,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_school_lesson_reschedule_returns_structured_conflicts():
    _student, _instructor_user, school, _enrollment, instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-reschedule-conflict-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    second_student = create_user("lesson-reschedule-conflict-student@example.com")
    second_enrollment = CourseEnrollment.objects.create(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    second_lesson_start = get_next_available_lesson_start(days_ahead=3)
    second_lesson = DrivingLesson.objects.create(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=second_lesson_start,
        ends_at=second_lesson_start + timedelta(minutes=90),
        practice_units=2,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{second_lesson.uuid}/",
        {
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["conflicts"] == [
        {
            "field": "instructorUuid",
            "message": "Instruktor ma już zaplanowaną lekcję w tym terminie.",
        },
        {
            "field": "vehicleUuid",
            "message": "Pojazd jest już zajęty w tym terminie.",
        },
    ]
    second_lesson.refresh_from_db()
    assert second_lesson.status == DrivingLessonStatus.SCHEDULED


def test_school_lesson_can_be_rescheduled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-reschedule-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    starts_at = get_next_available_lesson_start(days_ahead=3)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/",
        {
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancelled_by == manager
    assert response.data["status"] == "scheduled"
    assert response.data["uuid"] != str(lesson.uuid)
    new_lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert new_lesson.rescheduled_from == lesson
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_RESCHEDULED,
    ).exists()
