"""The learner's own record of what happened outside the product: private to its author, and
never a way to move the exam gate, which belongs to the school.
"""

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.models import LearnerDeclaration
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from tests.helpers.api import authenticated_client

pytestmark = pytest.mark.django_db

User = get_user_model()

LIST_URL = "/api/v1/driver-zone/declarations/"


def create_user(email="learner@example.com"):
    now = timezone.now()

    return User.objects.create_user(
        email=email,
        password="StrongPass123!",
        terms_accepted_at=now,
        terms_accepted_version=CURRENT_TERMS_VERSION,
        privacy_accepted_at=now,
        privacy_accepted_version=CURRENT_PRIVACY_VERSION,
        data_confirmed_at=now,
        email_verified_at=now,
    )


def test_a_guest_cannot_read_declarations():
    response = APIClient().get(LIST_URL)

    assert response.status_code in (401, 403)


def test_a_learner_records_a_step_the_product_cannot_see():
    user = create_user()

    response = authenticated_client(user).post(
        LIST_URL,
        {
            "kind": "PKK_APPLIED",
            "happenedOn": "2026-08-10",
            "note": "Złożone w urzędzie na Marszałkowskiej.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["kind"] == "PKK_APPLIED"
    assert response.data["kindLabel"] == "Wniosek o PKK złożony"
    assert LearnerDeclaration.objects.filter(user=user).count() == 1


def test_repeating_a_step_corrects_the_date_instead_of_duplicating_it():
    user = create_user()
    client = authenticated_client(user)

    client.post(
        LIST_URL,
        {"kind": "MEDICAL_BOOKED", "happenedOn": "2026-08-01"},
        format="json",
    )
    client.post(
        LIST_URL,
        {"kind": "MEDICAL_BOOKED", "happenedOn": "2026-08-12"},
        format="json",
    )

    declarations = LearnerDeclaration.objects.filter(user=user)
    assert declarations.count() == 1
    assert str(declarations.first().happened_on) == "2026-08-12"


def test_a_note_longer_than_the_form_allows_is_refused():
    user = create_user()

    response = authenticated_client(user).post(
        LIST_URL,
        {"kind": "PKK_APPLIED", "happenedOn": "2026-08-10", "note": "x" * 501},
        format="json",
    )

    assert response.status_code == 400
    assert "Notatka może mieć maksymalnie 500 znaków." in str(response.data)
    assert not LearnerDeclaration.objects.filter(user=user).exists()


def test_a_note_of_exactly_the_limit_is_kept():
    user = create_user()

    response = authenticated_client(user).post(
        LIST_URL,
        {"kind": "PKK_APPLIED", "happenedOn": "2026-08-10", "note": "x" * 500},
        format="json",
    )

    assert response.status_code == 201
    assert len(LearnerDeclaration.objects.get(user=user).note) == 500


def test_an_unknown_step_is_refused():
    user = create_user()

    response = authenticated_client(user).post(
        LIST_URL,
        {"kind": "BOUGHT_A_CAR", "happenedOn": "2026-08-10"},
        format="json",
    )

    assert response.status_code == 400


def test_one_learner_never_sees_another_learners_declarations():
    mine = create_user("mine@example.com")
    theirs = create_user("theirs@example.com")
    LearnerDeclaration.objects.create(user=theirs, kind="WORD_BOOKED", happened_on="2026-08-09")

    response = authenticated_client(mine).get(LIST_URL)

    assert response.status_code == 200
    assert response.data["items"] == []


def test_a_learner_cannot_delete_somebody_elses_declaration():
    mine = create_user("mine@example.com")
    theirs = create_user("theirs@example.com")
    declaration = LearnerDeclaration.objects.create(
        user=theirs, kind="WORD_BOOKED", happened_on="2026-08-09"
    )

    response = authenticated_client(mine).delete(f"{LIST_URL}{declaration.uuid}/")

    assert response.status_code == 404
    assert LearnerDeclaration.objects.filter(pk=declaration.pk).exists()


def test_a_learner_removes_their_own_declaration():
    user = create_user()
    declaration = LearnerDeclaration.objects.create(
        user=user, kind="DOCUMENT_COLLECTED", happened_on="2026-08-11"
    )

    response = authenticated_client(user).delete(f"{LIST_URL}{declaration.uuid}/")

    assert response.status_code == 204
    assert not LearnerDeclaration.objects.filter(pk=declaration.pk).exists()


def test_a_declaration_is_not_part_of_the_readiness_model():
    """The exam gate must not be reachable from a note: the model has no relation to a course,
    so no readiness computation can read it even by accident.
    """
    field_names = {field.name for field in LearnerDeclaration._meta.get_fields()}

    assert "enrollment" not in field_names
    assert "course" not in field_names
    assert "school" not in field_names
