from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.emails import REGISTRATION_PENDING_DETAIL
from apps.users.models.email_events import (
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from apps.users.serializers.birth_date import MAX_BIRTH_AGE_YEARS
from tests.helpers.email import FAILING_EMAIL_BACKEND

pytestmark = pytest.mark.django_db

REGISTRATION_PAYLOAD = {
    "email": "new-driver@example.com",
    "password": "StrongPass123!",
    "firstName": "Anna",
    "lastName": "Nowak",
    "birthDate": "2000-01-20",
    "phone": "+48 600 700 800",
    "confirmData": True,
    "acceptTerms": True,
    "acceptPrivacy": True,
}


def test_user_can_register_with_required_profile_data(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    client = APIClient()

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    # The response no longer echoes the profile: it is the same generic line for
    # a new and a taken address, so the endpoint cannot tell them apart.
    assert response.data["detail"] == REGISTRATION_PENDING_DETAIL
    assert "email" not in response.data
    assert "firstName" not in response.data
    assert "password" not in response.data
    assert len(mailoutbox) == 1

    user = get_user_model().objects.get(email="new-driver@example.com")
    assert user.phone == "+48 600 700 800"
    assert str(user.birth_date) == "2000-01-20"
    assert user.terms_accepted_at is not None
    assert user.privacy_accepted_at is not None
    assert user.data_confirmed_at is not None


def test_registration_with_a_taken_email_is_indistinguishable_from_a_new_one(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    client = APIClient()

    first = client.post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")
    assert first.status_code == 201
    mailoutbox.clear()

    # The same address again: someone probing whether it is registered must get
    # the exact same answer, and no second account may be created.
    second = client.post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")

    assert second.status_code == first.status_code == 201
    assert second.data["detail"] == first.data["detail"] == REGISTRATION_PENDING_DETAIL
    assert get_user_model().objects.filter(email=REGISTRATION_PAYLOAD["email"]).count() == 1
    # The real owner is told, once, that the account already exists.
    assert len(mailoutbox) == 1
    assert "już istnieje" in mailoutbox[0].subject


def test_registration_requires_terms_privacy_and_data_confirmation():
    client = APIClient()

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": False,
            "acceptTerms": False,
            "acceptPrivacy": False,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "confirmData" in response.data
    assert "acceptTerms" in response.data
    assert "acceptPrivacy" in response.data
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_registration_rejects_birth_date_older_than_typo_guard():
    client = APIClient()
    too_old_birth_date = date(
        timezone.localdate().year - MAX_BIRTH_AGE_YEARS - 1,
        1,
        1,
    )

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": too_old_birth_date.isoformat(),
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["birthDate"][0] == (
        f"Podaj datę urodzenia nie starszą niż {MAX_BIRTH_AGE_YEARS} lat."
    )
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_registration_rejects_future_birth_date():
    client = APIClient()
    future_birth_date = date(timezone.localdate().year + 1, 1, 1)

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": future_birth_date.isoformat(),
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["birthDate"][0] == "Data urodzenia nie może być z przyszłości."
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_registration_fails_when_mail_provider_is_not_configured(settings):
    """L26-KOM-06: a channel that cannot send must not answer 201."""
    settings.EMAIL_PROVIDER = "resend"
    settings.RESEND_API_KEY = ""
    client = APIClient()

    response = client.post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")

    assert response.status_code == 503
    assert "detail" in response.data
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_registration_rolls_back_the_account_when_the_provider_rejects_the_message(settings):
    settings.EMAIL_PROVIDER = "smtp"
    settings.EMAIL_BACKEND = FAILING_EMAIL_BACKEND
    client = APIClient()

    response = client.post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")

    assert response.status_code == 503
    # An account nobody can confirm, on an address nobody can register again,
    # is the state this rollback exists to prevent.
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_registration_is_refused_for_an_address_that_already_bounced_hard():
    """QA-MAIL-011: a previously bounced address does not deserve a fresh account."""
    EmailSuppression.objects.create(
        email=REGISTRATION_PAYLOAD["email"],
        reason=EmailSuppressionReason.HARD_BOUNCE,
        source=EmailSuppressionSource.RESEND_WEBHOOK,
        suppressed_at=timezone.now(),
    )
    client = APIClient()

    response = client.post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")

    assert response.status_code == 503
    assert not get_user_model().objects.filter(email=REGISTRATION_PAYLOAD["email"]).exists()
