"""Every date the school panel takes stays within 1900-2100, and a phone typed there follows the profile's rule."""

import pytest
from django.urls import reverse
from rest_framework import serializers

from apps.common.date_fields import (
    NONEXISTENT_DATE_MESSAGE,
    OUT_OF_RANGE_MESSAGE,
    BoundedDateField,
    BoundedDateTimeField,
)
from apps.schools.models import SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.serializers.students import SchoolStudentEnrollmentCreateSerializer
from apps.schools.serializers.vehicles import SchoolVehicleWriteSerializer
from tests.helpers.api import authenticated_client
from tests.helpers.request_serializers import request_body_serializers
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _panel_dates():
    for serializer in request_body_serializers():
        if not serializer.__module__.startswith("apps.schools."):
            continue
        for name, field in serializer().fields.items():
            if not field.read_only and isinstance(
                field, serializers.DateField | serializers.DateTimeField
            ):
                yield f"{serializer.__qualname__}.{name}", field


def test_every_date_the_panel_takes_is_bounded():
    unbounded = {
        name
        for name, field in _panel_dates()
        if not isinstance(field, BoundedDateField | BoundedDateTimeField)
    }

    assert unbounded == set()


def test_the_check_reaches_the_panel_forms():
    assert request_body_serializers() >= {
        SchoolStudentEnrollmentCreateSerializer,
        SchoolVehicleWriteSerializer,
    }
    assert "SchoolVehicleWriteSerializer.inspectionValidUntil" in dict(_panel_dates())


@pytest.fixture
def school():
    return create_school("OSK Granice")


@pytest.fixture
def client(school):
    office = create_membership(create_user("biuro@example.com"), school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(office.user)


def _enrol(client, school, **overrides):
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    return client.post(
        reverse("school-student-enrollment-create", args=[school.uuid]),
        {
            "email": "nowy.kursant@example.com",
            "firstName": "Jan",
            "lastName": "Nowak",
            "offerUuid": str(offer.uuid),
            "totalPrice": 3800,
            **overrides,
        },
        format="json",
    )


@pytest.mark.parametrize("started_at", ["0001-01-01", "9999-12-31"], ids=["year-1", "year-9999"])
def test_a_course_start_outside_the_range_is_refused(client, school, started_at):
    response = _enrol(client, school, startedAt=started_at)

    assert response.status_code == 400
    assert response.data["startedAt"] == [OUT_OF_RANGE_MESSAGE]


def test_a_course_start_on_a_day_that_does_not_exist_says_so(client, school):
    response = _enrol(client, school, startedAt="2027-02-29")

    assert response.status_code == 400
    assert response.data["startedAt"] == [NONEXISTENT_DATE_MESSAGE]


def test_a_vehicle_inspection_outside_the_range_is_refused(client, school):
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/",
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "WA GRAN 1",
            "licenseCategory": "B",
            "inspectionValidUntil": "9999-12-31",
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["inspectionValidUntil"] == [OUT_OF_RANGE_MESSAGE]


@pytest.mark.parametrize("phone", ["CHAOS abc", "<script>1</script>"], ids=["letters", "markup"])
def test_a_phone_typed_in_the_panel_gets_the_profile_message(client, school, phone):
    learner = create_user("kursant@example.com")
    profile = authenticated_client(learner).patch(
        "/api/v1/auth/me/", {"phone": phone}, format="json"
    )

    panel = _enrol(client, school, phone=phone)

    assert profile.status_code == panel.status_code == 400
    assert panel.data["phone"] == profile.data["phone"] == ["Podaj poprawny numer telefonu."]


def test_a_dialable_phone_typed_in_the_panel_is_kept(client, school):
    response = _enrol(client, school, phone="+48 601 234 567")

    assert response.status_code == 201
