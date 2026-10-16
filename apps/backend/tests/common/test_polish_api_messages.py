"""A refusal reaches the person in Polish, the ones DRF and Django word themselves included."""

import json
import uuid

import pytest
from django.urls import reverse
from django.utils import translation
from django.utils.functional import Promise
from rest_framework import exceptions, fields, relations, serializers, validators

from apps.schools.models import SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _is_english(value):
    # A lazy message the Polish catalogue answers with its own source text was never translated.
    if not isinstance(value, Promise):
        return False
    with translation.override("pl"):
        polish = str(value)
    with translation.override("en"):
        return polish == str(value)


def _english_messages():
    for module in (fields, relations, serializers, validators, exceptions):
        for name, cls in vars(module).items():
            if not isinstance(cls, type) or cls.__module__ != module.__name__:
                continue
            for key, value in getattr(cls, "default_error_messages", {}).items():
                if _is_english(value):
                    yield f"{name}.{key}"
            for attr in (
                "message",
                "default_detail",
                "extra_detail_singular",
                "extra_detail_plural",
            ):
                if _is_english(vars(cls).get(attr)):
                    yield f"{name}.{attr}"


def test_no_drf_message_is_left_in_english():
    assert sorted(_english_messages()) == []


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        (serializers.BooleanField(), "może", "Wybierz tak albo nie."),
        (
            serializers.DateTimeField(),
            "9999-12-31T23:59:59Z",
            "Data jest poza obsługiwanym zakresem.",
        ),
    ],
    ids=["boolean", "date-time-overflow"],
)
def test_a_field_refuses_in_polish(field, value, message):
    with pytest.raises(serializers.ValidationError) as refusal:
        field.run_validation(value)

    assert refusal.value.detail == [message]


@pytest.fixture
def school():
    return create_school("OSK Komunikaty")


@pytest.fixture
def client(school):
    office = create_membership(create_user("biuro@example.com"), school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(office.user)


def _enrol(client, school, **overrides):
    payload = {
        "email": "kursant@example.com",
        "firstName": "Jan",
        "lastName": "Nowak",
        "offerUuid": str(uuid.UUID("00000000-0000-0000-0000-000000000001")),
        "totalPrice": 3800,
        **overrides,
    }
    # Sent as text, because a lone surrogate cannot be encoded the way the test client encodes JSON.
    return client.post(
        reverse("school-student-enrollment-create", args=[school.uuid]),
        json.dumps(payload),
        content_type="application/json",
    )


def test_a_malformed_identifier_text_and_character_are_refused_in_polish(client, school):
    response = _enrol(
        client, school, offerUuid="nie-uuid", firstName={"imie": 1}, lastName="\ud800"
    )

    assert response.status_code == 400
    assert response.data["offerUuid"] == ["Niepoprawny identyfikator."]
    assert response.data["firstName"] == ["Podaj tekst."]
    assert response.data["lastName"] == ["Tekst zawiera niedozwolony znak."]


def test_a_record_that_does_not_exist_is_refused_in_polish(client, school):
    SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )

    response = _enrol(client, school)

    assert response.status_code == 404
    assert response.data["detail"] == "Nie znaleziono."
