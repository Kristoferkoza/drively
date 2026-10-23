import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import (
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from tests.helpers.api import authenticated_client
from tests.helpers.email import FAILING_EMAIL_BACKEND
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_authenticated_user_can_change_password():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/password/change/",
        {
            "currentPassword": "StrongPass123!",
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "NewStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 204

    user.refresh_from_db()
    assert user.check_password("NewStrongPass123!")


def test_change_password_rejects_invalid_current_password():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/password/change/",
        {
            "currentPassword": "WrongPass123!",
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "NewStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "currentPassword" in response.data

    user.refresh_from_db()
    assert user.check_password("StrongPass123!")


def test_change_password_requires_matching_confirmation():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/password/change/",
        {
            "currentPassword": "StrongPass123!",
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "DifferentStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "confirmPassword" in response.data

    user.refresh_from_db()
    assert user.check_password("StrongPass123!")


def test_password_change_updates_last_password_change_timestamp():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/password/change/",
        {
            "currentPassword": "StrongPass123!",
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "NewStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 204

    user.refresh_from_db()
    assert user.last_password_change_at is not None


def test_password_reset_request_returns_generic_message_for_existing_user(settings, mailoutbox):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/password/reset/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    assert response.status_code == 200
    assert "detail" in response.data
    assert "debugResetUrl" in response.data
    assert len(mailoutbox) == 1
    assert "driver@example.com" in mailoutbox[0].to
    assert response.data["debugResetUrl"] in mailoutbox[0].body


@pytest.mark.parametrize(
    ("typed", "sent"),
    [("SARA@Example.com", 1), (chr(0x17F) + "ara@example.com", 0)],
    ids=["case-twin", "long-s"],
)
def test_password_reset_request_matches_the_stored_address_exactly(
    settings, mailoutbox, typed, sent
):
    """PostgreSQL's UPPER folds the long s (U+017F) into "S" while the per-address mail limit keys on lower(),
    so a folding lookup would give one mailbox a fresh budget for every such spelling.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(email="sara@example.com", password="StrongPass123!")

    response = APIClient().post(
        "/api/v1/auth/password/reset/request/", {"email": typed}, format="json"
    )

    assert response.status_code == 200
    assert len(mailoutbox) == sent


def test_password_reset_request_reports_a_dead_mail_channel(settings):
    """Better an honest 503 than a link we never sent."""
    settings.EMAIL_PROVIDER = "smtp"
    settings.EMAIL_BACKEND = FAILING_EMAIL_BACKEND
    create_user(email="driver@example.com", password="StrongPass123!")
    client = APIClient()

    response = client.post(
        "/api/v1/auth/password/reset/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    assert response.status_code == 503
    assert "detail" in response.data


def test_password_reset_request_does_not_reveal_missing_email(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    client = APIClient()

    response = client.post(
        "/api/v1/auth/password/reset/request/",
        {"email": "missing@example.com"},
        format="json",
    )

    assert response.status_code == 200
    assert "detail" in response.data
    assert "debugResetUrl" not in response.data
    assert len(mailoutbox) == 0


def test_password_reset_request_does_not_reveal_a_suppressed_address_has_an_account(
    settings, mailoutbox
):
    """Suppression must not become an account-existence oracle:
    the answer is the same neutral 200 with or without an account.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(email="bounced@example.com", password="StrongPass123!")
    EmailSuppression.objects.create(
        email="bounced@example.com",
        reason=EmailSuppressionReason.HARD_BOUNCE,
        source=EmailSuppressionSource.RESEND_WEBHOOK,
        suppressed_at=timezone.now(),
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/password/reset/request/",
        {"email": "bounced@example.com"},
        format="json",
    )

    assert response.status_code == 200
    assert "debugResetUrl" not in response.data
    assert len(mailoutbox) == 0


def test_password_reset_confirm_changes_password(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()

    reset_response = client.post(
        "/api/v1/auth/password/reset/request/",
        {"email": "driver@example.com"},
        format="json",
    )
    reset_url = reset_response.data["debugResetUrl"]
    uid, token = reset_url.rstrip("/").split("/")[-2:]

    response = client.post(
        "/api/v1/auth/password/reset/confirm/",
        {
            "uid": uid,
            "token": token,
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "NewStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 204
    user.refresh_from_db()
    assert user.check_password("NewStrongPass123!")
    assert user.last_password_change_at is not None


def test_password_reset_confirm_rejects_invalid_token():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/password/reset/confirm/",
        {
            "uid": str(user.pk),
            "token": "invalid-token",
            "newPassword": "NewStrongPass123!",
            "confirmPassword": "NewStrongPass123!",
        },
        format="json",
    )

    assert response.status_code == 400
    user.refresh_from_db()
    assert user.check_password("StrongPass123!")
