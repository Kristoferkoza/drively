"""A payment risk links only to a money block its reader can open."""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import CourseInstallment
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from apps.schools.serializers.student_risks import PAYMENT_HANDLED_BY_OFFICE
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _overdue_risk(response):
    return next(risk for risk in response.data["risks"] if risk["code"] == "PAYMENT_OVERDUE")


def test_the_office_gets_the_link_to_the_schedule_and_the_instructor_who_handles_it():
    school = create_school("OSK Zasięg Rozliczeń")
    instructor = create_membership(
        create_user("payment-reach-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    office = create_user("payment-reach-office@example.com")
    create_membership(office, school, OFFICE_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("payment-reach-learner@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 9, 1),
        assigned_instructor=instructor,
    )
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1200,
        due_on=timezone.localdate() - timedelta(days=7),
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"
    installments = f"{url}installments/"

    office_card = authenticated_client(office).get(url)
    instructor_card = authenticated_client(instructor.user).get(url)

    # The office runs the schedule without finance: amounts of the rates, no ledger.
    assert office_card.data["payments"] is None
    assert authenticated_client(office).get(installments).status_code == 200
    assert _overdue_risk(office_card)["actionLabel"] == "Sprawdź raty"

    assert authenticated_client(instructor.user).get(installments).status_code == 403
    risk = _overdue_risk(instructor_card)
    assert risk["actionLabel"] == ""
    assert risk["description"] == PAYMENT_HANDLED_BY_OFFICE
    assert risk["title"] == "Rata po terminie"
