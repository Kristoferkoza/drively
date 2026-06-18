import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    DrivingLessonStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_lesson_fixture,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_school_lesson_can_be_cancelled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-cancel-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Instruktor jest niedostępny."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Instruktor jest niedostępny."
    assert lesson.cancelled_by == manager
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CANCELLED,
    ).exists()


def test_school_lesson_completion_updates_enrollment_progress():
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {
            "completionNote": (
                "Kursant ćwiczył parkowanie i wymaga jeszcze pracy nad lusterkami."
            )
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "completed"
    assert (
        response.data["completionNote"]
        == "Kursant ćwiczył parkowanie i wymaga jeszcze pracy nad lusterkami."
    )
    assert response.data["completedByName"] == "Adam Instruktor"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == "COMPLETED"
    assert lesson.completed_at is not None
    assert lesson.completed_by == instructor_user
    assert (
        lesson.completion_note
        == "Kursant ćwiczył parkowanie i wymaga jeszcze pracy nad lusterkami."
    )
    assert enrollment.practice_done == 7
    assert enrollment.last_lesson_at == lesson.starts_at
    assert enrollment.next_lesson_at is None


def test_school_lesson_can_be_marked_as_no_show_by_instructor():
    student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/no-show/",
        {"note": "Kursant nie pojawił się na miejscu startu."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "no_show"
    assert response.data["noShowNote"] == "Kursant nie pojawił się na miejscu startu."
    assert response.data["noShowMarkedByName"] == "Adam Instruktor"
    assert response.data["noShowMarkedAt"] is not None
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.NO_SHOW
    assert lesson.no_show_marked_by == instructor_user
    assert lesson.no_show_note == "Kursant nie pojawił się na miejscu startu."
    assert lesson.no_show_marked_at is not None
    assert enrollment.practice_done == 5
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.SYSTEM,
        title="Oznaczono nieobecność na jeździe",
    ).exists()


def test_no_show_lesson_cannot_be_completed_later():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.status = DrivingLessonStatus.NO_SHOW
    lesson.no_show_marked_by = instructor_user
    lesson.save(update_fields=["status", "no_show_marked_by", "updated_at"])

    client = APIClient()
    client.force_authenticate(user=instructor_user)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {},
        format="json",
    )

    assert response.status_code == 400
    assert response.data[0] == "Nieobecności nie można oznaczyć jako zakończonej."
