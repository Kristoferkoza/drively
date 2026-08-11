"""A second submit of the same checkout does not charge twice.

The enrolment checkout had neither an idempotency key nor a duplicate guard, so
a slow response plus a Back-and-submit (or a second tab) produced two SUCCEEDED
payments and two ACTIVE courses for the same offer, each with its own document
checklist and its own row in the training register.
"""

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePayment,
    DrivingSchool,
    SchoolCourseOffer,
)

pytestmark = pytest.mark.django_db


def _selling_school(**fields):
    """A school approved to take money, because these tests buy a course.

    A school in onboarding cannot sell (L26-PAY-02), and the subject here is
    the enrollment checkout, not the gate in front of it.
    """
    school = DrivingSchool.objects.create(**fields)
    approve_school_seller_account(school)
    return school


ENROLL_URL = "/api/v1/schools/course-offers/{uuid}/enroll/"
PAYLOAD = {"acceptedTerms": True, "acceptedPolicy": True}


def _offer():
    school = _selling_school(
        name="OSK Podwojny Zapis",
        city="Warszawa",
        email="dup@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    return SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )


def test_a_second_submit_is_refused_and_does_not_charge_again(django_user_model):
    user = django_user_model.objects.create_user(
        email="podwojny@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    offer = _offer()
    client = APIClient()
    client.force_authenticate(user=user)

    first = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")
    assert first.status_code == 201

    second = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")

    assert second.status_code == 400
    assert "aktywny kurs" in str(second.data)
    assert CourseEnrollment.objects.filter(user=user, course_offer=offer).count() == 1
    assert CoursePayment.objects.filter(user=user, course_offer=offer).count() == 1


def test_enrolling_again_after_the_course_closed_is_allowed(django_user_model):
    user = django_user_model.objects.create_user(
        email="wznowienie@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    offer = _offer()
    client = APIClient()
    client.force_authenticate(user=user)

    assert (
        client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json").status_code == 201
    )

    # Closing moves the course out of ACTIVE, and resuming training is a new
    # enrolment (L26-KUR-03) - the guard must not stand in the way of that.
    CourseEnrollment.objects.filter(user=user, course_offer=offer).update(
        status=CourseEnrollmentStatus.INACTIVE,
        closed_at=timezone.now(),
    )

    again = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")

    assert again.status_code == 201
    assert CourseEnrollment.objects.filter(user=user, course_offer=offer).count() == 2
