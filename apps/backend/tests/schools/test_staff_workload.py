from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.common.day_bounds import week_start_for
from apps.schools.models import (
    InstructorAvailabilitySlot,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
)

pytestmark = pytest.mark.django_db


def _next_week_start():
    """A Monday at least one week out, so it never collides with existing lessons."""
    return week_start_for(timezone.localdate() + timedelta(days=8))


def _make_instructor(school, *, active_students_count=3, categories=None):
    instructor_user = create_user(
        "workload-instructor@example.com", first_name="Adam", last_name="Instruktor"
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=categories or ["B"],
    )
    # The queue count is derived from the assignments themselves, so the
    # fixture has to create them rather than write a number nothing backs.
    for index in range(active_students_count):
        create_enrollment(
            user=create_user(f"workload-student-{index}@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            assigned_instructor=instructor,
        )
    return instructor


def _make_manager(school):
    manager = create_user("workload-manager@example.com")
    # Without `canTeachLessons`, which `MANAGER_WORK_PERMISSIONS` includes, so the manager is not an
    # instructor and stays out of the workload rows this file asserts.
    create_membership(
        manager,
        school,
        {**MANAGER_WORK_PERMISSIONS, "canTeachLessons": False},
    )
    return manager


def test_week_start_for_snaps_to_the_preceding_monday():
    any_day = timezone.localdate()
    monday = week_start_for(any_day)

    assert monday.weekday() == 0
    assert week_start_for(monday) == monday
    assert week_start_for(monday + timedelta(days=3)) == monday


def test_workload_returns_available_scheduled_and_free_hours():
    school = create_school()
    manager = _make_manager(school)
    instructor = _make_instructor(school)
    create_weekly_availability(school, instructor)  # Mon-Fri 08:00-18:00 -> 50h/week

    week_start = _next_week_start()
    lesson_start = timezone.make_aware(datetime.combine(week_start, time(10, 0)))
    student = create_user("workload-student@example.com")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=get_category("B"),
        starts_at=lesson_start,
        ends_at=lesson_start + timedelta(hours=2),
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/workload/",
        {"weekStart": week_start.isoformat()},
    )

    assert response.status_code == 200
    assert response.data["weekStart"] == week_start.isoformat()
    assert response.data["weekEnd"] == (week_start + timedelta(days=6)).isoformat()
    row = next(item for item in response.data["items"] if item["uuid"] == str(instructor.user.uuid))
    assert row["availableHours"] == 50.0
    assert row["scheduledHours"] == 2.0
    assert row["freeHours"] == 48.0
    # Three assigned, plus the unassigned learner this instructor drives with:
    # the count follows the student list, which reaches a stand-in's learners.
    assert row["queueCount"] == 4
    assert row["categories"] == ["B"]


def test_workload_subtracts_full_day_absence_exception():
    school = create_school()
    manager = _make_manager(school)
    instructor = _make_instructor(school, active_students_count=0)
    create_weekly_availability(school, instructor)  # 50h/week

    week_start = _next_week_start()
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=week_start,
        starts_at=time(8, 0),
        ends_at=time(18, 0),
        is_available=False,
        note="Urlop",
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/workload/",
        {"weekStart": week_start.isoformat()},
    )

    row = next(item for item in response.data["items"] if item["uuid"] == str(instructor.user.uuid))
    assert row["availableHours"] == 40.0
    assert row["scheduledHours"] == 0.0
    assert row["freeHours"] == 40.0


def test_workload_defaults_to_the_current_week_when_no_param_given():
    school = create_school()
    manager = _make_manager(school)

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 200
    assert response.data["weekStart"] == week_start_for(timezone.localdate()).isoformat()


def test_workload_requires_staff_view_permission():
    school = create_school()
    user = create_user("workload-no-access@example.com")
    create_membership(user, school, {"canViewLessons": True})
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 403


def test_workload_excludes_inactive_staff():
    school = create_school()
    manager = _make_manager(school)
    inactive_instructor = _make_instructor(school)
    inactive_instructor.status = SchoolStaffMembershipStatus.SUSPENDED
    inactive_instructor.save(update_fields=["status"])

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 200
    assert all(
        item["uuid"] != str(inactive_instructor.user.uuid) for item in response.data["items"]
    )


def test_workload_excludes_non_instructor_staff():
    school = create_school()
    manager = _make_manager(school)
    instructor = _make_instructor(school)

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    uuids = {item["uuid"] for item in response.data["items"]}
    assert uuids == {str(instructor.user.uuid)}
    assert str(manager.uuid) not in uuids


def test_workload_finds_an_instructor_with_no_position_value():
    """Nothing in the panel writes `position`, so the workload row is found
    by the `canTeachLessons` permission.
    """
    school = create_school()
    manager = _make_manager(school)
    instructor_user = create_user(
        "workload-no-position@example.com", first_name="Zofia", last_name="Bezpozycji"
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 200
    uuids = {item["uuid"] for item in response.data["items"]}
    assert str(instructor.user.uuid) in uuids


def _make_named_instructor(school, last_name):
    user = create_user(f"workload-{last_name.lower()}@example.com", last_name=last_name)
    return create_membership(user, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])


def _workload_order(client, school, **params):
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/workload/",
        {"weekStart": _next_week_start().isoformat(), **params},
    )
    assert response.status_code == 200
    return [item["lastName"] for item in response.data["items"]]


def test_workload_lists_the_most_free_hours_first_by_default():
    school = create_school()
    manager = _make_manager(school)
    # Alphabetically first, and without a schedule: no free hours at all.
    _make_named_instructor(school, "Adamska")
    busy = _make_named_instructor(school, "Borowa")
    free = _make_named_instructor(school, "Cieślak")
    create_weekly_availability(school, busy)
    create_weekly_availability(school, free)
    lesson_start = timezone.make_aware(datetime.combine(_next_week_start(), time(10, 0)))
    create_driving_lesson(
        enrollment=create_enrollment(
            user=create_user("workload-busy-student@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            assigned_instructor=busy,
        ),
        school=school,
        instructor=busy,
        category=get_category("B"),
        starts_at=lesson_start,
        ends_at=lesson_start + timedelta(hours=2),
    )
    client = authenticated_client(manager)

    assert _workload_order(client, school) == ["Cieślak", "Borowa", "Adamska"]
    assert _workload_order(client, school, sortBy="free-hours-asc") == [
        "Adamska",
        "Borowa",
        "Cieślak",
    ]
    # Equal queues keep the surname order.
    assert _workload_order(client, school, sortBy="queue-desc") == [
        "Borowa",
        "Adamska",
        "Cieślak",
    ]
    assert _workload_order(client, school, sortBy="unknown-desc") == [
        "Cieślak",
        "Borowa",
        "Adamska",
    ]
