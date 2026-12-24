"""The roster (``students:view``, in the instructor preset) shows payment status but not amounts.
The instructor is assigned to the student, since an unassigned one sees an empty list and
the test would pass without proving anything.
"""

from datetime import date

import pytest
from django.utils import timezone

from apps.schools.models import CourseEnrollment, CoursePayment
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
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
    assert item["payment"]["status"] == "PAID"
    assert item["fullName"]


def test_finance_capability_still_sees_the_money(school_with_paid_student):
    item = _roster(school_with_paid_student, OWNER_WORK_PERMISSIONS, "money-manager@example.com")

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

    visible = _detail(school, OWNER_WORK_PERMISSIONS, "ledger-manager@example.com", paid)
    assert [row["amount"] for row in visible["payments"]] == [AMOUNT]

    empty = _detail(school, OWNER_WORK_PERMISSIONS, "ledger-manager-2@example.com", unpaid)
    assert empty["payments"] == []


@pytest.mark.parametrize(
    ("permissions", "sees_money"),
    [(INSTRUCTOR_WORK_PERMISSIONS, False), (OWNER_WORK_PERMISSIONS, True)],
)
def test_the_course_history_names_amounts_only_to_whoever_sees_the_money(
    school_with_paid_student, permissions, sees_money
):
    school = school_with_paid_student
    membership = create_membership(create_user("money-history@example.com"), school, permissions)
    enrollment = CourseEnrollment.objects.get(school=school)
    CoursePayment.objects.filter(enrollment=enrollment).update(
        refunded_amount=1000, refunded_at=timezone.now()
    )
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(assigned_instructor=membership)

    response = authenticated_client(membership.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"
    )

    assert response.status_code == 200
    payments = [event for event in response.data["timeline"] if event["category"] == "PAYMENT"]
    assert {event["type"] for event in payments} == {"PAYMENT_SUCCEEDED", "PAYMENT_REFUNDED"}
    assert all(("Kwota" in event["description"]) is sees_money for event in payments)
