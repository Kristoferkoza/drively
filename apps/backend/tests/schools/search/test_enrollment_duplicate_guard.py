"""A second submit of the same checkout does not charge twice
or open a second course.
"""

import pytest
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePayment,
    DrivingSchool,
    SchoolCourseOffer,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def _selling_school(**fields):
    """A school approved to take money, because these tests buy a course.

    A school in onboarding cannot sell, and the subject here is
    the enrollment checkout, not the gate in front of it.
    """
    school = DrivingSchool.objects.create(**fields)
    approve_school_seller_account(school)
    return school


ENROLL_URL = "/api/v1/schools/course-offers/{uuid}/enroll/"
PAYLOAD = {
    "acceptedTerms": True,
    "acceptedPolicy": True,
    "acceptedServiceStart": True,
}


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
    )


def test_a_second_submit_is_refused_and_does_not_charge_again(django_user_model):
    user = create_user(
        email="podwojny@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    offer = _offer()
    client = authenticated_client(user)

    first = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")
    assert first.status_code == 201

    second = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")

    assert second.status_code == 400
    assert "aktywny kurs" in str(second.data)
    assert CourseEnrollment.objects.filter(user=user, course_offer=offer).count() == 1
    assert CoursePayment.objects.filter(user=user, course_offer=offer).count() == 1


def test_enrolling_again_after_the_course_closed_is_allowed(django_user_model):
    user = create_user(
        email="wznowienie@example.com",
        password="testpass123",
        birth_date=timezone.datetime(2000, 1, 1).date(),
    )
    offer = _offer()
    client = authenticated_client(user)

    assert (
        client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json").status_code == 201
    )

    # Closing moves the course out of ACTIVE, and resuming training is a new
    # enrolment - the guard must not stand in the way of that.
    CourseEnrollment.objects.filter(user=user, course_offer=offer).update(
        status=CourseEnrollmentStatus.INACTIVE,
        closed_at=timezone.now(),
    )

    again = client.post(ENROLL_URL.format(uuid=offer.uuid), PAYLOAD, format="json")

    assert again.status_code == 201
    assert CourseEnrollment.objects.filter(user=user, course_offer=offer).count() == 2
