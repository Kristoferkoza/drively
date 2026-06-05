import pytest
from rest_framework.test import APIClient

from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_public_email_verification_request_sends_generic_message(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/email/verification/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["debugEmailVerificationUrl"].startswith(
        "http://localhost:3000/potwierdz-email/"
    )
    assert len(mailoutbox) == 1


def test_authenticated_user_can_request_email_verification_link(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post("/api/v1/auth/email/verification/request/", {}, format="json")

    assert response.status_code == 200
    assert response.data["detail"]
    assert response.data["debugEmailVerificationUrl"].startswith(
        "http://localhost:3000/potwierdz-email/"
    )


def test_user_can_confirm_email_with_token(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    request_response = client.post(
        "/api/v1/auth/email/verification/request/", {}, format="json"
    )
    reset_path = request_response.data["debugEmailVerificationUrl"].split(
        "/potwierdz-email/", 1
    )[1]
    uid, token = reset_path.split("/", 1)

    client.force_authenticate(user=None)
    confirm_response = client.post(
        "/api/v1/auth/email/verification/confirm/",
        {"uid": uid, "token": token},
        format="json",
    )

    assert confirm_response.status_code == 204
    user.refresh_from_db()
    assert user.email_verified_at is not None
