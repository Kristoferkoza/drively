"""One account per address, whatever the letter case.

Addresses are stored in lower case and the password sign-in lowers what was typed the same way, so the address a school typed and the one the person types reach the same account; the database still refuses a case twin written past the manager.
"""

import importlib
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, get_category
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module("apps.users.migrations.0034_lowercase_user_emails")
EDITOR = SimpleNamespace(connection=SimpleNamespace(alias="default"))


def test_a_second_account_differing_only_in_letter_case_is_refused():
    create_user("kursantka.ala@example.com")

    # objects.create skips the manager's normalisation, as a raw write would.
    with pytest.raises(IntegrityError), transaction.atomic():
        get_user_model().objects.create(email="Kursantka.Ala@example.com")


def test_a_learner_added_from_the_panel_signs_in_whatever_the_letter_case():
    school = create_school("OSK Wielkie Litery")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=get_category("B"),
        name="Kurs standardowy",
        base_price=4200,
        theory_hours=30,
        practice_hours=30,
    )
    office = create_membership(create_user("office@example.com"), school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(office.user).post(
        reverse("school-student-enrollment-create", args=[school.uuid]),
        {
            "email": "Jan.Kowalski@Example.com",
            "firstName": "Jan",
            "lastName": "Kowalski",
            "offerUuid": str(offer.uuid),
            "totalPrice": 3800,
        },
        format="json",
    )
    assert response.status_code == 201

    learner = get_user_model().objects.get(email="jan.kowalski@example.com")
    # The invitation gives the way in; here the person has taken it.
    learner.set_password("StrongPass123!")
    learner.email_verified_at = timezone.now()
    learner.save(update_fields=["password", "email_verified_at"])

    for typed in ("jan.kowalski@example.com", "Jan.Kowalski@Example.com"):
        sign_in = APIClient().post(
            "/api/v1/auth/token/",
            {"email": typed, "password": "StrongPass123!"},
            format="json",
        )
        assert sign_in.status_code == 200, typed


def test_a_unicode_look_alike_of_the_address_does_not_sign_in():
    create_user(
        "kursant.ola@example.com", password="StrongPass123!", email_verified_at=timezone.now()
    )

    # PostgreSQL's UPPER folds the long s into "S", which the login throttle's lowered key does not.
    response = APIClient().post(
        "/api/v1/auth/token/",
        {"email": "kurſant.ola@example.com", "password": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 401


def test_the_migration_lowers_addresses_stored_with_capitals():
    capitals = create_user("ola.nowak@example.com")
    lower = create_user("ewa.lis@example.com")
    get_user_model().objects.filter(pk=capitals.pk).update(email="Ola.Nowak@Example.COM")

    MIGRATION.lowercase_emails(apps, EDITOR)

    capitals.refresh_from_db()
    lower.refresh_from_db()
    assert capitals.email == "ola.nowak@example.com"
    assert lower.email == "ewa.lis@example.com"
