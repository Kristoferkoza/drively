"""L26-AN-05 — the handful of numbers a school owner asks about.

Narrowed deliberately by the owner: a few charts now. These tests pin the two
things that matter — the series are scoped to the school, and money is gated.
"""

from datetime import timedelta
from decimal import Decimal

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
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

ANALYTICS_URL = "/api/v1/schools/memberships/{uuid}/analytics/"


def _client(school, slug, permissions):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"analytics-{slug}-{school.pk}@example.com"),
        school=school,
        position=slug,
        permissions=permissions,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client


def _enrollment(school, slug, *, practice_done="0.00"):
    return CourseEnrollment.objects.create(
        user=create_user(f"analytics-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=10),
        practice_done=Decimal(practice_done),
        practice_required=Decimal("30.00"),
    )


def test_enrolments_are_counted_per_month_for_this_school_only():
    school = create_school("OSK Analityka")
    other = create_school("OSK Analityka Obca")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "a")
    _enrollment(other, "b")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert sum(point["count"] for point in response.data["enrollmentsByMonth"]) == 1
    assert response.data["activeStudentCount"] == 1


def test_progress_bands_place_a_student_where_they_actually_are():
    school = create_school("OSK Analityka Postep")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "c", practice_done="20.00")  # 66% -> 51-75%

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    bands = {row["label"]: row["count"] for row in response.data["progressBands"]}
    assert bands["51-75%"] == 1
    assert bands["0-25%"] == 0


def test_money_is_visible_to_finance_roles():
    school = create_school("OSK Analityka Finanse")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "d")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1200,
        due_on=timezone.localdate(),
        paid_at=timezone.now(),
    )
    CourseInstallment.objects.create(enrollment=enrollment, amount=800, due_on=timezone.localdate())

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.data["showMoney"] is True
    assert response.data["money"]["paidAmount"] == 1200
    assert response.data["money"]["outstandingAmount"] == 800


def test_an_instructor_sees_the_operational_numbers_but_no_money():
    school = create_school("OSK Analityka Instruktor")
    client = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, "e")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["showMoney"] is False
    assert response.data["money"] is None
