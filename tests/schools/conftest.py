"""Shared fixtures for the tests/schools package.

These fixtures are designed for direct-service tests (no HTTP client) that
exercise lesson scheduling and rescheduling logic.  They mirror the setup
used in tests/schools/lessons/ but expose named pytest fixtures instead of
the imperative create_lesson_fixture() helper so that tests can declare only
the pieces they actually need.
"""

from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import (
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

# ---------------------------------------------------------------------------
# Core school, staff and enrollment fixtures
# ---------------------------------------------------------------------------


@pytest.fixture()
def school():
    """A driving school with school-wide Monday-Friday availability."""
    s = create_school("OSK Fixture")
    create_weekly_availability(s)
    return s


@pytest.fixture()
def student_user():
    return create_user("fixture-student@example.com", first_name="Anna", last_name="Kursantka")


@pytest.fixture()
def instructor_user():
    return create_user(
        "fixture-instructor@example.com", first_name="Marek", last_name="Instruktor"
    )


@pytest.fixture()
def instructor_membership(school, instructor_user):
    """Instructor membership with individual availability Mon-Fri 08:00-20:00."""
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, membership)
    return membership


@pytest.fixture()
def staff_membership(school, instructor_user):
    """Manager-level membership used as the *acting* membership in service calls.

    Reuses instructor_user so that availability checks for that instructor pass
    when we reference the same instructor in lesson payloads.  The membership
    has both manager and instructor permissions.
    """
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor / Manager",
        permissions=MANAGER_WORK_PERMISSIONS | INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, membership)
    return membership


@pytest.fixture()
def vehicle(school):
    category = get_category("B")
    return SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )


@pytest.fixture()
def enrollment(school, student_user):
    return CourseEnrollment.objects.create(
        user=student_user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )


# ---------------------------------------------------------------------------
# Time range fixture
# ---------------------------------------------------------------------------


@pytest.fixture()
def future_available_range(school, staff_membership):
    """A (starts_at, ends_at) tuple >25 h ahead, 90 min long, fully within
    the instructor/school availability (Mon-Fri 08:00-20:00).

    Starts at 10:00 on a weekday at least 25 hours from now so the 24-hour
    proposal validation (validate_lesson_proposal_start) passes.
    """
    # get_next_available_lesson_start(days_ahead=2) gives us a weekday 2+ days
    # out at 10:00 local time — well beyond the 24-hour window.
    starts_at = get_next_available_lesson_start(days_ahead=2)
    ends_at = starts_at + timedelta(minutes=90)
    return starts_at, ends_at


@pytest.fixture()
def outside_availability_range(school, staff_membership):
    """A (starts_at, ends_at) tuple >25 h ahead, 90 min long, OUTSIDE
    the instructor availability (Mon-Fri 08:00-18:00).

    Uses 20:00-21:30 on a weekday ≥2 days ahead so:
    - >25 h from now (no 24-hour proposal-window collision)
    - The weekly availability ends at 18:00, so 20:00-21:30 is not covered
    - No date exception covers this slot (none created in these fixtures)
    """
    target_date = timezone.localdate() + timedelta(days=2)
    while target_date.weekday() >= 5:
        target_date += timedelta(days=1)
    starts_at = timezone.make_aware(datetime.combine(target_date, time(20, 0)))
    ends_at = starts_at + timedelta(minutes=90)
    return starts_at, ends_at


# ---------------------------------------------------------------------------
# Lesson fixtures
# ---------------------------------------------------------------------------


@pytest.fixture()
def scheduled_lesson(school, enrollment, staff_membership, vehicle):
    """A SCHEDULED lesson 1 day ahead using the staff_membership instructor."""
    category = get_category("B")
    starts_at = get_next_available_lesson_start(days_ahead=1)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=staff_membership,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )


@pytest.fixture()
def proposed_lesson(school, enrollment, staff_membership, vehicle):
    """A PROPOSED lesson >24 h ahead using the staff_membership instructor."""
    category = get_category("B")
    starts_at = get_next_available_lesson_start(days_ahead=2)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=staff_membership,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )
