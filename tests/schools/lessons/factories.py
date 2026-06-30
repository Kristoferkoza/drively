"""Plain Django ORM helpers for lesson documentation tests.

No factory_boy — follows the project convention of bare ORM calls.
"""

import itertools
from datetime import timedelta

from django.utils import timezone

from apps.schools.models.choices import LessonOfficialEntryStatus
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture, create_user

_counter = itertools.count(1)


def LessonOfficialEntryFactory(
    *,
    status=LessonOfficialEntryStatus.DRAFT,
    ended_at=None,
):
    """Build a ``LessonOfficialEntry`` in an isolated lesson fixture.

    Each call creates fresh users/school/lesson objects with unique emails so
    tests can call this multiple times without unique-constraint violations.
    """
    n = next(_counter)
    _student, instructor_user, school, _enrollment, _instructor, lesson = (
        create_lesson_fixture.__wrapped__()
        if hasattr(create_lesson_fixture, "__wrapped__")
        else _make_fixture(n)
    )

    lesson.status = "COMPLETED"
    lesson.completion_note = "Test."
    lesson.completed_by = instructor_user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )

    official_entry, _ = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )

    if status != official_entry.status:
        official_entry.status = status
        official_entry.save(update_fields=["status", "updated_at"])

    if ended_at is not None:
        # Also shift started_at so the check constraint ended_at > started_at holds.
        duration = official_entry.ended_at - official_entry.started_at
        official_entry.ended_at = ended_at
        official_entry.started_at = ended_at - duration
        official_entry.save(update_fields=["started_at", "ended_at", "updated_at"])

    return official_entry


def _make_fixture(n):
    """Create a unique lesson fixture without re-importing create_lesson_fixture
    (avoids email collisions across multiple factory calls in the same test run).
    """
    from datetime import date

    from apps.licensing.models import LicenseCategory
    from apps.schools.models import (
        CourseEnrollment,
        DrivingLesson,
        DrivingLessonStatus,
        DrivingSchool,
        SchoolStaffMembership,
        SchoolVehicle,
    )
    from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
    from tests.helpers.schools import create_weekly_availability

    student = create_user(f"factory-student-{n}@example.com", first_name="Lena", last_name="K")
    instructor_user = create_user(
        f"factory-instructor-{n}@example.com", first_name="Adam", last_name="I"
    )
    school = DrivingSchool.objects.create(name=f"OSK Factory {n}", city="Kraków")
    create_weekly_availability(school)
    category = LicenseCategory.objects.get(code="B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    now = timezone.now()
    starts_at = now - timedelta(hours=2)
    ends_at = now - timedelta(hours=1)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=ends_at,
        practice_units=2,
    )
    return student, instructor_user, school, enrollment, instructor, lesson
