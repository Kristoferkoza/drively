from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _make_lesson(enrollment, instructor, vehicle, category, *, status, units, offset_days):
    starts_at = timezone.now() + timedelta(days=offset_days)
    return DrivingLesson.objects.create(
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
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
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

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    practice = response.data["progress"]["practice"]
    assert practice["done"] == Decimal("4.00")
    assert practice["required"] == Decimal("30.00")
    # 4 completed + 1.5 no-show; the cancelled lesson is excluded.
    assert practice["used"] == Decimal("5.50")
    assert practice["reserved"] == Decimal("1.00")
