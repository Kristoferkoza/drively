"""L26-SEC-03 — instructor scope on the school lesson list.

A member who only teaches (canTeachLessons) must see only their own lessons and
must not be able to PII-search students of lessons they do not teach. Mirrors the
calendar's own-instructor scoping; managers/staff overseers still see everyone.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.lessons import apply_instructor_lesson_scope
from tests.helpers.schools import (
    create_school,
    create_user,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db

LESSONS_URL = "/api/v1/schools/memberships/{uuid}/lessons/"


def _instructor_with_lesson(school, slug, student_last_name):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"instructor-{slug}@example.com", first_name="Inst", last_name=slug),
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    student = create_user(
        f"student-{slug}@example.com", first_name="Kursant", last_name=student_last_name
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
    )
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=get_category("B"),
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    starts_at = get_next_available_lesson_start()
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        vehicle=vehicle,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )
    return membership, student, lesson


def _manager(school):
    return SchoolStaffMembership.objects.create(
        user=create_user("manager@example.com"),
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
    )


def test_instructor_sees_only_own_lessons():
    school = create_school("OSK Scope Lekcje")
    membership_a, _, _ = _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")

    client = APIClient()
    client.force_authenticate(user=membership_a.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1


def test_manager_sees_every_lesson():
    school = create_school("OSK Wszystkie Lekcje")
    _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")
    manager = _manager(school)

    client = APIClient()
    client.force_authenticate(user=manager.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 2


def test_instructor_search_does_not_leak_other_students_pii():
    """The core SEC-03 criterion: instructor A cannot find instructor B's student
    by surname through the lesson-list search."""
    school = create_school("OSK PII")
    membership_a, _, _ = _instructor_with_lesson(school, "a", "Kowalski")
    _, student_b, _ = _instructor_with_lesson(school, "b", "Nowak")

    client = APIClient()
    client.force_authenticate(user=membership_a.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid), {"search": student_b.last_name})

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_apply_instructor_lesson_scope_limits_and_passes_through():
    school = create_school("OSK Helper")
    membership_a, _, lesson_a = _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")
    manager = _manager(school)

    base = DrivingLesson.objects.filter(school=school)
    scoped = apply_instructor_lesson_scope(base, membership_a)
    assert list(scoped) == [lesson_a]

    # A team-wide overseer is not narrowed.
    assert apply_instructor_lesson_scope(base, manager).count() == 2
