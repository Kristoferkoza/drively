from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    DrivingLessonStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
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


def _make_lesson(enrollment, instructor, vehicle, category, *, status, units, offset_days, **extra):
    starts_at = timezone.now() + timedelta(days=offset_days)
    return create_driving_lesson(
        **extra,
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=status,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=int(units * 60)),
        practice_units=units,
    )


def test_my_course_progress_reports_used_and_reserved_practice_units():
    student = create_user("progress-student@example.com")
    instructor_user = create_user("progress-instructor@example.com")
    school = create_school("OSK Postep Praktyki")
    category = get_category("B")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        instructor_name="",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("4.00"),
        practice_required=Decimal("30.00"),
    )
    # No-show is permanently lost and counts as used.
    _make_lesson(
        enrollment,
        instructor,
        vehicle,
        category,
        status=DrivingLessonStatus.NO_SHOW,
        units=Decimal("1.50"),
        offset_days=-10,
    )
    # Scheduled future lesson is reserved, not yet used.
    _make_lesson(
        enrollment,
        instructor,
        vehicle,
        category,
        status=DrivingLessonStatus.SCHEDULED,
        units=Decimal("1.00"),
        offset_days=3,
    )
    # A normal cancellation releases the hour, so it is neither used nor reserved.
    _make_lesson(
        enrollment,
        instructor,
        vehicle,
        category,
        status=DrivingLessonStatus.CANCELLED,
        units=Decimal("1.00"),
        offset_days=-5,
    )
    # A late cancellation that forfeited the hour counts as used.
    _make_lesson(
        enrollment,
        instructor,
        vehicle,
        category,
        status=DrivingLessonStatus.CANCELLED,
        units=Decimal("0.75"),
        offset_days=-4,
        hours_forfeited=True,
    )

    client = authenticated_client(student)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    practice = response.data["progress"]["practice"]
    assert practice["done"] == Decimal("4.00")
    assert practice["required"] == Decimal("30.00")
    # 4 completed + 1.5 no-show + 0.75 forfeited; the ordinary cancellation is excluded.
    assert practice["used"] == Decimal("6.25")
    assert practice["reserved"] == Decimal("1.00")


def test_my_course_progress_reports_theory_attendance_not_the_dead_counter():
    """theory_done stopped being written when theory attendance shipped
    the attendance register, so a student's own course card must not show 0
    hours after they sat through a full register-tracked class."""
    student = create_user("progress-theory-student@example.com")
    school = create_school("OSK Postep Teorii")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=0,
        theory_required=30,
    )
    starts_at = timezone.now()
    session = TheorySession.objects.create(
        school=school,
        topic="Znaki drogowe",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )
    TheoryAttendance.objects.create(
        session=session,
        enrollment=enrollment,
        status=TheoryAttendanceStatus.PRESENT,
    )

    client = authenticated_client(student)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    theory = response.data["progress"]["theory"]
    assert theory["done"] == 2
    assert theory["required"] == 30
