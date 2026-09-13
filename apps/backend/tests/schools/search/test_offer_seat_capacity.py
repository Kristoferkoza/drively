"""L26-MKT-04 slice 1 - an offer can run out of seats.

Until now the concept of a seat did not exist, so "the last place" could not be
oversold because there was no last place. These cases pin the three things that
change: a stated capacity is visible, a full offer refuses the checkout before
charging anybody, and an offer with no stated capacity says nothing at all.
"""

from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolCourseOffer,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_selling_school, create_user

pytestmark = pytest.mark.django_db

OFFER_URL = "/api/v1/schools/course-offers/{uuid}/"
ENROLL_URL = "/api/v1/schools/course-offers/{uuid}/enroll/"


def _offer(school, *, seat_capacity=None):
    return SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
        seat_capacity=seat_capacity,
    )


def _enroll_someone(offer, email, *, status=CourseEnrollmentStatus.ACTIVE):
    return create_enrollment(
        user=create_user(email),
        school=offer.school,
        course_offer=offer,
        category=offer.category.code,
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
    )


def _buyer():
    user = create_user("kupujacy-miejsce@example.com", birth_date=date(2005, 1, 1))
    return authenticated_client(user)


def _checkout_payload():
    return {
        "acceptedTerms": True,
        "acceptedPolicy": True,
        "acceptedServiceStart": True,
    }


class TestVisibleSeats:
    def test_an_offer_without_a_stated_capacity_says_nothing(self):
        # None is "the school never answered", not "unlimited" - the client has
        # to be able to tell those apart, so it must not arrive as a number.
        offer = _offer(create_selling_school("OSK Miejsca Brak Deklaracji"))

        response = APIClient().get(OFFER_URL.format(uuid=offer.uuid))

        assert response.status_code == 200
        assert response.data["seatsLeft"] is None

    def test_seats_left_counts_down_with_enrollments(self):
        offer = _offer(create_selling_school("OSK Miejsca Liczenie"), seat_capacity=3)
        _enroll_someone(offer, "kursant-1@example.com")

        response = APIClient().get(OFFER_URL.format(uuid=offer.uuid))

        assert response.data["seatsLeft"] == 2

    def test_a_suspended_learner_still_holds_a_seat(self):
        # A suspended course has somewhere to come back to; reselling that place
        # would mean the school promised it twice.
        offer = _offer(create_selling_school("OSK Miejsca Zawieszony"), seat_capacity=2)
        _enroll_someone(
            offer,
            "kursant-zawieszony@example.com",
            status=CourseEnrollmentStatus.SUSPENDED,
        )

        response = APIClient().get(OFFER_URL.format(uuid=offer.uuid))

        assert response.data["seatsLeft"] == 1

    def test_a_finished_course_frees_its_seat(self):
        offer = _offer(create_selling_school("OSK Miejsca Zakonczony"), seat_capacity=2)
        _enroll_someone(
            offer,
            "kursant-zakonczony@example.com",
            status=CourseEnrollmentStatus.INACTIVE,
        )

        response = APIClient().get(OFFER_URL.format(uuid=offer.uuid))

        assert response.data["seatsLeft"] == 2

    def test_seats_never_go_below_zero(self):
        # A school may lower the capacity below what it already sold - that is
        # how it stops selling - and nobody is thrown out for it.
        offer = _offer(create_selling_school("OSK Miejsca Obnizone"), seat_capacity=1)
        _enroll_someone(offer, "kursant-a@example.com")
        _enroll_someone(offer, "kursant-b@example.com")

        response = APIClient().get(OFFER_URL.format(uuid=offer.uuid))

        assert response.data["seatsLeft"] == 0


class TestFullOffer:
    def test_a_full_offer_refuses_the_checkout_without_charging(self):
        offer = _offer(create_selling_school("OSK Miejsca Komplet"), seat_capacity=1)
        _enroll_someone(offer, "kursant-pierwszy@example.com")

        response = _buyer().post(
            ENROLL_URL.format(uuid=offer.uuid), _checkout_payload(), format="json"
        )

        assert response.status_code == 400
        assert "wolnych miejsc" in str(response.data)
        # Nothing was charged: the seat is checked before the provider is called.
        assert CourseEnrollment.objects.filter(course_offer=offer).count() == 1

    def test_the_last_seat_is_still_sold(self):
        offer = _offer(create_selling_school("OSK Miejsca Ostatnie"), seat_capacity=2)
        _enroll_someone(offer, "kursant-jedyny@example.com")

        response = _buyer().post(
            ENROLL_URL.format(uuid=offer.uuid), _checkout_payload(), format="json"
        )

        assert response.status_code == 201
        assert CourseEnrollment.objects.filter(course_offer=offer).count() == 2

    def test_an_offer_without_a_capacity_sells_as_before(self):
        offer = _offer(create_selling_school("OSK Miejsca Bez Limitu"))
        _enroll_someone(offer, "kursant-inny@example.com")

        response = _buyer().post(
            ENROLL_URL.format(uuid=offer.uuid), _checkout_payload(), format="json"
        )

        assert response.status_code == 201
