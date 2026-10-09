from datetime import date, timedelta

import pytest

from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.serializers.student_practice_balance import build_school_student_practice_balance
from apps.schools.services.lesson_conflicts import build_lesson_time_label
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_lesson_fixture,
    create_membership,
    create_user,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_school_lesson_reschedule_returns_structured_conflicts():
    student, _instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-reschedule-conflict-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    second_student = create_user("lesson-reschedule-conflict-student@example.com")
    second_enrollment = create_enrollment(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    second_lesson_start = get_next_available_lesson_start(days_ahead=3)
    second_lesson = create_driving_lesson(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        starts_at=second_lesson_start,
        ends_at=second_lesson_start + timedelta(minutes=90),
        practice_units=2,
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{second_lesson.uuid}/",
        {
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    # The office gets the blocking lesson's own time, student and
    # (for the vehicle) plate, not a bare "already taken".
    blocking_time_label = build_lesson_time_label(lesson)
    blocking_student_name = f"{student.first_name} {student.last_name}"
    assert response.data["conflicts"] == [
        {
            "field": "instructorUuid",
            "message": (
                f"Instruktor ma już zaplanowaną jazdę {blocking_time_label} "
                f"z kursantem {blocking_student_name}."
            ),
        },
        {
            "field": "vehicleUuid",
            "message": (
                f"{lesson.vehicle.brand} {lesson.vehicle.model} {lesson.vehicle.registration_number} "
                "ma już zaplanowaną jazdę "
                f"{blocking_time_label} z kursantem {blocking_student_name}."
            ),
        },
    ]
    second_lesson.refresh_from_db()
    assert second_lesson.status == DrivingLessonStatus.SCHEDULED


def test_school_lesson_can_be_rescheduled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-reschedule-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    # Another hour of the same day: a date helper can land on the lesson's own day.
    starts_at = lesson.starts_at + timedelta(hours=2)

    client = authenticated_client(manager)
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


def test_a_location_only_change_edits_the_lesson_in_place_without_a_moved_notice():
    student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-edit-in-place-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/",
        {"startLocation": "Plac przy WORD, brama 2"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["uuid"] == str(lesson.uuid)
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert lesson.start_location == "Plac przy WORD, brama 2"
    assert not DrivingLesson.objects.filter(rescheduled_from=lesson).exists()
    assert not UserNotification.objects.filter(
        user=student, type=UserNotificationType.LESSON_RESCHEDULED
    ).exists()


def test_a_lesson_moved_to_another_term_is_not_counted_as_cancelled():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-moved-not-cancelled-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    starts_at = lesson.starts_at + timedelta(hours=2)

    response = authenticated_client(manager).patch(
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
    balance = build_school_student_practice_balance(enrollment)
    assert balance["cancelledUnits"] == 0
