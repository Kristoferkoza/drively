from datetime import date

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.users.services.anonymization import anonymize_user
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

User = get_user_model()

PASSWORD = "StrongPass123!"


def _create_person(email: str = "odchodzi@example.com"):
    return create_user(
        email=email,
        password=PASSWORD,
        first_name="Anna",
        last_name="Kowalska",
        phone="+48 500 100 200",
        birth_date=date(1998, 4, 12),
    )


def test_deleting_an_account_frees_the_address_for_the_same_person(settings):
    """The criterion of L26-OPER-04, stated as its own test.

    Deletion used to set is_active = False, and registration refused an address
    that already existed, so leaving was a one way door. This asserts the way
    back rather than the internals: after erasure the same address registers.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    person = _create_person()

    anonymize_user(person)

    response = APIClient().post(
        "/api/v1/auth/register/",
        {
            "email": "odchodzi@example.com",
            "password": PASSWORD,
            "firstName": "Anna",
            "lastName": "Kowalska",
            "birthDate": "1998-04-12",
            "phone": "+48 500 100 200",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 201, response.content
    # A second, separate account: the first row survives because the school's
    # documentation points at it.
    assert User.objects.filter(email__iexact="odchodzi@example.com").count() == 1
    assert User.objects.count() == 2


def test_anonymisation_strips_the_person_and_blocks_the_password():
    person = _create_person(email="strip@example.com")

    anonymize_user(person)
    person.refresh_from_db()

    assert person.anonymized_at is not None
    assert person.is_active is False
    assert person.email == f"usuniete-{person.uuid}@konto.invalid"
    assert person.last_name == ""
    assert person.phone == ""
    assert person.birth_date is None
    # An unusable password cannot be guessed by anybody checking for a blank one.
    assert person.check_password(PASSWORD) is False
    assert person.has_usable_password() is False


def test_anonymising_twice_changes_nothing():
    person = _create_person(email="dwarazy@example.com")

    anonymize_user(person)
    person.refresh_from_db()
    first_email = person.email
    first_stamp = person.anonymized_at

    anonymize_user(person)
    person.refresh_from_db()

    # Idempotent on purpose: a retried request must not rewrite the address to a
    # second unroutable value, which would make the original unrecoverable in
    # support.
    assert person.email == first_email
    assert person.anonymized_at == first_stamp
