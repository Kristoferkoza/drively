"""L26-ABAC-03: the student roster stops handing out amounts (regression).

The roster is gated on ``students:view``, which the instructor preset grants.
Classification is what keeps the money out of it: payment *status* stays
operational, the *amount* is financial.

The instructor here is assigned to the student on purpose. L26-KUR-01 later
narrowed the roster to an instructor's own students, so an unassigned one now
sees an empty list, which would make this test pass by accident, asserting
nothing about amounts. Being the student's instructor is the case that has to
hold: reaching the row and still not reaching the money.
"""

from datetime import date

import pytest
from django.utils import timezone

from apps.schools.models import CourseEnrollment, CoursePayment
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

AMOUNT = 320000


@pytest.fixture
def school_with_paid_student():
    school = create_school("OSK Klasyfikacja Kwot")
    student = create_user("money-student@example.com", first_name="Lena", last_name="K")
    enrollment = create_enrollment(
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


def _roster(school, permissions, email, *, assign_to_enrollment=False):
    membership = create_membership(create_user(email), school, permissions)
    if assign_to_enrollment:
        CourseEnrollment.objects.filter(school=school).update(assigned_instructor=membership)
    client = authenticated_client(membership.user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")
    assert response.status_code == 200
    assert response.data["items"], "the roster must reach the student, or nothing is asserted"
    return response.data["items"][0]


def test_instructor_sees_the_roster_but_not_the_money(school_with_paid_student):
    item = _roster(
        school_with_paid_student,
        INSTRUCTOR_WORK_PERMISSIONS,
        "money-instructor@example.com",
        assign_to_enrollment=True,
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


def _detail(school, permissions, email, enrollment, *, assign_to_enrollment=False):
    membership = create_membership(create_user(email), school, permissions)
    if assign_to_enrollment:
        CourseEnrollment.objects.filter(pk=enrollment.pk).update(assigned_instructor=membership)
    response = authenticated_client(membership.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"
    )
    assert response.status_code == 200
    return response.data


def test_the_payment_ledger_tells_withheld_apart_from_unpaid(school_with_paid_student):
    school = school_with_paid_student
    paid = CourseEnrollment.objects.get(school=school)
    unpaid = create_enrollment(
        user=create_user("money-unpaid@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 2, 1),
    )

    withheld = _detail(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        "ledger-instructor@example.com",
        paid,
        assign_to_enrollment=True,
    )
    assert withheld["payments"] is None

    visible = _detail(school, MANAGER_WORK_PERMISSIONS, "ledger-manager@example.com", paid)
    assert [row["amount"] for row in visible["payments"]] == [AMOUNT]

    empty = _detail(school, MANAGER_WORK_PERMISSIONS, "ledger-manager-2@example.com", unpaid)
    assert empty["payments"] == []
