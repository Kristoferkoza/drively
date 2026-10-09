from datetime import timedelta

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
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_one_settlement_rule_feeds_the_queue_the_inbox_and_the_learner():
    school = create_school("OSK Rozliczenie Jazd")
    student = create_user("settlement-student@example.com")
    enrollment = create_enrollment(
        user=student, school=school, started_at=timezone.localdate() - timedelta(days=30)
    )
    manager = create_user("settlement-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        create_user("settlement-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    category = get_category("B")
    lesson_fields = {
        "enrollment": enrollment,
        "school": school,
        "instructor": instructor,
        "vehicle": create_vehicle(school, category),
        "category": category,
        "practice_units": 2,
    }
    now = timezone.now()
    overdue = create_driving_lesson(**lesson_fields, starts_at=now - timedelta(hours=4))
    upcoming = create_driving_lesson(**lesson_fields, starts_at=now + timedelta(days=2))
    completed = create_driving_lesson(
        **lesson_fields,
        starts_at=now - timedelta(days=1),
        status=DrivingLessonStatus.COMPLETED,
    )
    office = authenticated_client(manager)

    queue = office.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"scope": "settlement", "limit": 50, "offset": 0},
    )
    assert queue.status_code == 200
    assert [item["uuid"] for item in queue.data["items"]] == [str(overdue.uuid)]

    inbox = office.get(f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/")
    assert inbox.status_code == 200
    assert [
        item["subjectUuid"]
        for item in inbox.data["items"]
        if item["eventType"] == "LESSON_REQUIRES_SETTLEMENT"
    ] == [str(overdue.uuid)]

    calendar = authenticated_client(student).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/range/",
        {
            "dateFrom": (timezone.localdate() - timedelta(days=2)).isoformat(),
            "dateTo": (timezone.localdate() + timedelta(days=3)).isoformat(),
        },
    )
    assert calendar.status_code == 200
    statuses = {
        event["uuid"]: event["status"]
        for event in calendar.data["events"]
        if event["type"] == "lesson"
    }
    assert statuses == {
        str(overdue.uuid): "awaiting_school_confirmation",
        str(upcoming.uuid): "scheduled",
        str(completed.uuid): "completed",
    }


def test_a_lesson_that_just_ended_moves_from_today_to_settlement_on_the_dashboard():
    """The instructor's tile counts what the queue lists, not only yesterday's lessons."""
    school = create_school("OSK Rozliczenie Pulpit")
    enrollment = create_enrollment(
        user=create_user("settlement-dash-student@example.com"),
        school=school,
        started_at=timezone.localdate() - timedelta(days=30),
    )
    manager = create_user("settlement-dash-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        create_user("settlement-dash-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    category = get_category("B")
    now = timezone.now()
    just_ended = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=create_vehicle(school, category),
        category=category,
        starts_at=now - timedelta(minutes=61),
        ends_at=now - timedelta(minutes=1),
    )

    dashboard = authenticated_client(instructor.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/dashboard/"
    )
    queue = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"scope": "settlement", "limit": 50, "offset": 0},
    )

    assert [item["uuid"] for item in queue.data["items"]] == [str(just_ended.uuid)]
    assert [item["uuid"] for item in dashboard.data["myPendingLessons"]] == [str(just_ended.uuid)]
    assert dashboard.data["myTodayLessons"] == []


def test_the_dashboard_counts_every_lesson_to_settle_not_only_the_preview():
    """Seven lessons to settle: the tile says seven, the preview lists six."""
    school = create_school("OSK Rozliczenie Liczba")
    enrollment = create_enrollment(
        user=create_user("settlement-count-student@example.com"),
        school=school,
        started_at=timezone.localdate() - timedelta(days=30),
    )
    instructor = create_membership(
        create_user("settlement-count-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    category = get_category("B")
    vehicle = create_vehicle(school, category)
    now = timezone.now()
    for days_ago in range(1, 8):
        starts_at = now - timedelta(days=days_ago)
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=starts_at,
            ends_at=starts_at + timedelta(hours=1),
        )

    dashboard = authenticated_client(instructor.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/dashboard/"
    )

    assert len(dashboard.data["pendingLessons"]) == 6
    assert dashboard.data["pendingLessonsCount"] == 7
    assert len(dashboard.data["myPendingLessons"]) == 6


def test_the_settlement_queue_takes_the_lessons_list_scope_for_each_role():
    school = create_school("OSK Rozliczenie Zakres")
    owner = create_user("settlement-scope-owner@example.com")
    create_membership(owner, school, {**MANAGER_WORK_PERMISSIONS, "canTeachLessons": False})
    instructor = create_membership(
        create_user("settlement-scope-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    other = create_membership(
        create_user("settlement-scope-other@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    enrollment = create_enrollment(
        user=create_user("settlement-scope-student@example.com"),
        school=school,
        started_at=timezone.localdate() - timedelta(days=30),
    )
    category = get_category("B")
    vehicle = create_vehicle(school, category)
    ended = timezone.now() - timedelta(days=1)
    for membership in (instructor, other):
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            instructor=membership,
            vehicle=vehicle,
            category=category,
            starts_at=ended,
            ends_at=ended + timedelta(hours=1),
        )
    url = f"/api/v1/schools/memberships/{school.uuid}/dashboard/"

    owner_view = authenticated_client(owner).get(url)
    instructor_view = authenticated_client(instructor.user).get(url)

    assert owner_view.data["pendingLessonsCount"] == 2
    assert owner_view.data["myPendingLessons"] == []
    assert instructor_view.data["pendingLessonsCount"] == 1
    assert len(instructor_view.data["myPendingLessons"]) == 1
