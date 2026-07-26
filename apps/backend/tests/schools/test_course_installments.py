"""L26-FIN-02 — the instalment schedule a school keeps for a course.

Paying in instalments is what driving schools actually do; the product knew only
about one online payment per enrollment. An overdue instalment warns whoever
schedules a lesson and never blocks one (owner's decision, 2026-07-26).
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseInstallment,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

INSTALMENTS_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/installments/"
PAYMENT_URL = (
    "/api/v1/schools/memberships/{uuid}/students/{enrollment}"
    "/installments/{installment}/payment/"
)


def _staff(school, slug, permissions):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"instalment-{slug}-{school.pk}@example.com"),
        school=school,
        position=slug,
        permissions=permissions,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client, membership


def _enrollment(school, slug="a"):
    return CourseEnrollment.objects.create(
        user=create_user(f"instalment-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def test_the_office_agrees_an_instalment_and_the_summary_adds_up():
    school = create_school("OSK Raty")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 1200, "dueOn": "2026-09-01", "note": "Zaliczka"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["totalAmount"] == 1200
    assert response.data["outstandingAmount"] == 1200
    assert response.data["paidAmount"] == 0
    assert response.data["installments"][0]["note"] == "Zaliczka"


def test_an_overdue_instalment_is_reported_but_never_blocks_scheduling():
    """The owner's decision: warn, do not refuse to teach."""
    school = create_school("OSK Raty Zalegle")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "overdue")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=800,
        due_on=timezone.localdate() - timedelta(days=3),
    )

    response = client.get(INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["overdueCount"] == 1
    assert response.data["overdueAmount"] == 800
    assert response.data["installments"][0]["isOverdue"] is True
    assert response.data["blocksScheduling"] is False


def test_an_instalment_due_later_is_not_overdue():
    school = create_school("OSK Raty Przyszle")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "future")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=500,
        due_on=timezone.localdate() + timedelta(days=10),
    )

    response = client.get(INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid))

    assert response.data["overdueCount"] == 0
    assert response.data["installments"][0]["isOverdue"] is False


def test_recording_a_payment_twice_is_not_an_error():
    """Confirming a payment the office already confirmed means the same thing."""
    school = create_school("OSK Raty Oplacone")
    client, _ = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "paid")
    installment = CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=600,
        due_on=timezone.localdate(),
    )
    url = PAYMENT_URL.format(
        uuid=school.uuid, enrollment=enrollment.uuid, installment=installment.uuid
    )

    first = client.post(url, {}, format="json")
    installment.refresh_from_db()
    paid_at = installment.paid_at
    second = client.post(url, {}, format="json")
    installment.refresh_from_db()

    assert first.status_code == 200
    assert second.status_code == 200
    assert installment.paid_at == paid_at
    assert second.data["paidAmount"] == 600
    assert second.data["outstandingAmount"] == 0


def test_an_instructor_cannot_agree_an_instalment():
    school = create_school("OSK Raty Uprawnienia")
    client, _ = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "guard")

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 100, "dueOn": "2026-09-01"},
        format="json",
    )

    assert response.status_code in (403, 404)


def test_a_closed_course_takes_no_new_instalments():
    """History stays; nothing new is agreed on a course that ended (L26-KUR-03)."""
    school = create_school("OSK Raty Zamkniety")
    client, _ = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "closed")
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["closed_at"])

    response = client.post(
        INSTALMENTS_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"amount": 100, "dueOn": "2026-09-01"},
        format="json",
    )

    assert response.status_code == 400
