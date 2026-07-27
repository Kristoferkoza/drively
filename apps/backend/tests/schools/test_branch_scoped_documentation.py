"""Branch-scoped office members can open the outstanding-documentation list.

The branch filter only runs for an office member scoped to branches, so a
model without a ``branch`` column answers 500 to exactly those members and
nobody else. That is the narrowest audience in the product and the one least
likely to show up in manual testing, which is how it reached production.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db

OUTSTANDING_URL = "/api/v1/schools/memberships/{uuid}/lessons/documentation/outstanding/"


def _branch(school, name):
    return Branch.objects.create(school=school, name=name, city="Warszawa")


def _office(school, branch):
    membership = SchoolStaffMembership.objects.create(
        user=create_user("branch-office@example.com", first_name="Ola", last_name="Biuro"),
        school=school,
        position="Biuro",
        permissions=OFFICE_WORK_PERMISSIONS,
        all_branches=False,
    )
    membership.branches.set([branch])
    return membership


def _lesson(school, branch, *, instructor, student_slug):
    enrollment = CourseEnrollment.objects.create(
        user=create_user(f"{student_slug}@example.com", first_name="Kursant", last_name="B"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
        branch=branch,
    )
    starts_at = timezone.now() - timedelta(days=2)
    return DrivingLesson.objects.create(
        school=school,
        branch=branch,
        enrollment=enrollment,
        instructor=instructor,
        category=get_category(),
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
        status=DrivingLessonStatus.COMPLETED,
    )


def test_branch_scoped_office_can_open_the_outstanding_documentation_list():
    school = create_school("OSK Oddzialowa Dokumentacja")
    mokotow = _branch(school, "Mokotów")
    instructor = SchoolStaffMembership.objects.create(
        user=create_user("branch-instructor@example.com", first_name="Adam", last_name="I"),
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        all_branches=True,
    )
    _lesson(school, mokotow, instructor=instructor, student_slug="branch-student")
    office = _office(school, mokotow)

    client = APIClient()
    client.force_authenticate(user=office.user)
    response = client.get(OUTSTANDING_URL.format(uuid=school.uuid))

    assert response.status_code == 200
