from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.staff_workload import week_start_for
from tests.helpers.schools import (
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
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=categories or ["B"],
    )
    # The queue count is derived from the assignments themselves, so the
    # fixture has to create them rather than write a number nothing backs.
    for index in range(active_students_count):
        CourseEnrollment.objects.create(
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
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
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
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=lesson_start,
        ends_at=lesson_start + timedelta(hours=2),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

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
    assert row["queueCount"] == 3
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

    client = APIClient()
    client.force_authenticate(user=manager)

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

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 200
    assert response.data["weekStart"] == week_start_for(timezone.localdate()).isoformat()


def test_workload_requires_staff_view_permission():
    school = create_school()
    user = create_user("workload-no-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewLessons": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 403


def test_workload_excludes_inactive_staff():
    school = create_school()
    manager = _make_manager(school)
    inactive_instructor = _make_instructor(school)
    inactive_instructor.status = SchoolStaffMembershipStatus.SUSPENDED
    inactive_instructor.save(update_fields=["status"])

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    assert response.status_code == 200
    assert all(
        item["uuid"] != str(inactive_instructor.user.uuid) for item in response.data["items"]
    )


def test_workload_excludes_non_instructor_staff():
    school = create_school()
    manager = _make_manager(school)
    instructor = _make_instructor(school)

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/workload/")

    uuids = {item["uuid"] for item in response.data["items"]}
    assert uuids == {str(instructor.user.uuid)}
    assert str(manager.uuid) not in uuids
