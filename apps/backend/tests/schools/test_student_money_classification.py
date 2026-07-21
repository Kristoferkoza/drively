"""L26-ABAC-03: the student roster stops handing out amounts (regression).

The roster is gated on ``students:view``, which the instructor preset grants —
and it is not scoped to that instructor's own students. Together with the
``paymentStatus`` filter that made it a debt report on the whole school,
readable by every instructor. Classification is what closes it: payment
*status* stays operational, the *amount* is financial.
"""

from datetime import date

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import CourseEnrollment, CoursePayment, SchoolStaffMembership
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

AMOUNT = 320000


@pytest.fixture
def school_with_paid_student():
    school = create_school("OSK Klasyfikacja Kwot")
    student = create_user("money-student@example.com", first_name="Lena", last_name="K")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=AMOUNT,
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=AMOUNT,
        provider_reference="ABAC03-MONEY",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    return school


def _roster(school, permissions, email):
    SchoolStaffMembership.objects.create(
        user=create_user(email), school=school, permissions=permissions
    )
    client = APIClient()
    client.force_authenticate(user=SchoolStaffMembership.objects.get(user__email=email).user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")
    assert response.status_code == 200
    return response.data["items"][0]


def test_instructor_sees_the_roster_but_not_the_money(school_with_paid_student):
    item = _roster(
        school_with_paid_student, INSTRUCTOR_WORK_PERMISSIONS, "money-instructor@example.com"
    )

    assert item["totalPrice"] is None
    assert item["payment"]["amount"] is None
    # Operational half survives: the office still schedules around payment state.
    assert item["payment"]["status"] == "SUCCEEDED"
    assert item["fullName"]


def test_finance_capability_still_sees_the_money(school_with_paid_student):
    item = _roster(school_with_paid_student, MANAGER_WORK_PERMISSIONS, "money-manager@example.com")

    assert item["totalPrice"] == AMOUNT
    assert item["payment"]["amount"] == AMOUNT
