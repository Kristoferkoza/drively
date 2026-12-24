"""A price typed with extra zeros is refused at its field instead of failing the write with a 500."""

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse

from apps.schools.models import CourseEnrollment, SchoolCourseOffer
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.service_pricing import MAX_SERVICE_UNIT_PRICE
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db

# Three billion zloty, past the integer column every price is stored in.
TOO_LARGE = 3_000_000_000
COLUMN_CEILING = 2_147_483_647


def _school_url(school, path):
    return f"/api/v1/schools/memberships/{school.uuid}/{path}/"


def _enrolment(school):
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    return reverse("school-student-enrollment-create", args=[school.uuid]), {
        "email": f"kursant-{school.uuid.hex[:8]}@example.com",
        "firstName": "Ola",
        "lastName": "Zera",
        "offerUuid": str(offer.uuid),
        "totalPrice": TOO_LARGE,
    }


def _offer(school):
    return _school_url(school, "course-offers"), {
        "category": "B",
        "name": "Kurs podstawowy",
        "basePrice": TOO_LARGE,
    }


def _addon_service(school):
    return _school_url(school, "services"), {
        "name": "Jazda doszkalająca",
        "availableAsCourseAddon": True,
        "courseAddonPrice": TOO_LARGE,
    }


def _standalone_service(school):
    return _school_url(school, "services"), {
        "name": "Podstawienie auta",
        "standalonePrice": TOO_LARGE,
    }


def _hourly_rate(school):
    instructor = create_membership(
        create_user(f"stawka-{school.uuid.hex[:8]}@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    return _school_url(school, "instructor-settlements"), {
        "instructorUuid": str(instructor.user.uuid),
        "hourlyRate": TOO_LARGE,
    }


@pytest.mark.parametrize(
    ("request_for", "field", "ceiling"),
    [
        (_enrolment, "totalPrice", COLUMN_CEILING),
        (_offer, "basePrice", COLUMN_CEILING),
        # Lower than the column: a basket multiplies a service by its quantity.
        (_addon_service, "courseAddonPrice", MAX_SERVICE_UNIT_PRICE),
        (_standalone_service, "standalonePrice", MAX_SERVICE_UNIT_PRICE),
        (_hourly_rate, "hourlyRate", COLUMN_CEILING),
    ],
    ids=["enrolment", "offer", "addon-service", "standalone-service", "hourly-rate"],
)
def test_a_price_past_the_column_is_refused_at_its_field(request_for, field, ceiling):
    school = create_school(f"OSK Sufit {field}")
    manager = create_membership(
        create_user(f"sufit-{field.lower()}@example.com"), school, OWNER_WORK_PERMISSIONS
    )
    url, payload = request_for(school)

    response = authenticated_client(manager.user).post(url, payload, format="json")

    assert response.status_code == 400
    assert f"{ceiling}." in str(response.data[field])


def test_an_oversized_enrolment_price_creates_neither_the_learner_nor_the_course():
    school = create_school("OSK Sufit Zapis")
    manager = create_membership(
        create_user("sufit-zapis@example.com"), school, OWNER_WORK_PERMISSIONS
    )
    url, payload = _enrolment(school)

    response = authenticated_client(manager.user).post(url, payload, format="json")

    assert response.status_code == 400
    assert not CourseEnrollment.objects.filter(school=school).exists()
    assert not get_user_model().objects.filter(email=payload["email"]).exists()
