"""The instructor workload number counts real assignments.

It used to be a stored column nothing maintained: assigning a student did not
touch it and closing a course did not either, so only the demo seed ever put a
non-zero value in it. On demo data the board looked right; on a real school
every instructor read 0 - the number the office uses to decide who gets the
next student.
"""

from datetime import date
from decimal import Decimal

import pytest

from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.staff_counts import with_active_students_count
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _instructor(school):
    return SchoolStaffMembership.objects.create(
        user=create_user("counted-instructor@example.com", first_name="Adam", last_name="I"),
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        all_branches=True,
    )


def _enrollment(school, slug, *, instructor, status="ACTIVE", closed_at=None):
    return CourseEnrollment.objects.create(
        user=create_user(f"{slug}@example.com", first_name="Kursant", last_name=slug),
        school=school,
        category="B",
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
        practice_done=Decimal("1.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
        closed_at=closed_at,
    )


def _count(instructor):
    membership = with_active_students_count(
        SchoolStaffMembership.objects.filter(pk=instructor.pk)
    ).get()
    return membership.active_students_count


def test_the_count_follows_the_assignments():
    school = create_school("OSK Licznik")
    instructor = _instructor(school)
    assert _count(instructor) == 0

    _enrollment(school, "pierwszy", instructor=instructor)
    _enrollment(school, "drugi", instructor=instructor)

    assert _count(instructor) == 2


def test_inactive_and_closed_courses_do_not_count():
    school = create_school("OSK Licznik Zamkniete")
    instructor = _instructor(school)
    _enrollment(school, "aktywny", instructor=instructor)
    _enrollment(school, "nieaktywny", instructor=instructor, status="INACTIVE")

    from django.utils import timezone

    _enrollment(school, "zamkniety", instructor=instructor, closed_at=timezone.now())

    assert _count(instructor) == 1


def test_another_instructors_students_do_not_count():
    school = create_school("OSK Licznik Cudzy")
    instructor = _instructor(school)
    other = SchoolStaffMembership.objects.create(
        user=create_user("other-instructor@example.com", first_name="Ewa", last_name="I"),
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        all_branches=True,
    )
    _enrollment(school, "moj", instructor=instructor)
    _enrollment(school, "cudzy", instructor=other)

    assert _count(instructor) == 1
