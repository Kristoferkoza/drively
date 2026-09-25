import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models.email_events import (
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from tests.helpers.api import authenticated_client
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


def test_verification_request_does_not_reveal_a_suppressed_address_has_an_account(
    settings, mailoutbox
):
    """QA-MAIL-011: the same enumeration-safety fix as the password reset endpoint."""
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
        "/api/v1/auth/email/verification/request/",
        {"email": "bounced@example.com"},
        format="json",
    )

    assert response.status_code == 200
    assert "debugEmailVerificationUrl" not in response.data
    assert len(mailoutbox) == 0


def test_authenticated_user_can_request_email_verification_link(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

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
    client = authenticated_client(user)

    request_response = client.post("/api/v1/auth/email/verification/request/", {}, format="json")
    reset_path = request_response.data["debugEmailVerificationUrl"].split("/potwierdz-email/", 1)[1]
    uid, token = reset_path.split("/", 1)

    anonymous = APIClient()
    confirm_response = anonymous.post(
        "/api/v1/auth/email/verification/confirm/",
        {"uid": uid, "token": token},
        format="json",
    )

    assert confirm_response.status_code == 204
    user.refresh_from_db()
    assert user.email_verified_at is not None


def test_verification_message_offers_the_app_link_next_to_the_web_one(
    settings,
    mailoutbox,
):
    """L26-MOB-A01 slice 3/3: the journey without a browser.

    The web link stays first, because it works for everybody. The app link is
    the quiet second line that removes the browser for somebody who already has
    the app, and it carries the same uid and token, not a second pair.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.MOBILE_APP_SCHEME = "drively"
    create_user(email="driver@example.com", password="StrongPass123!")

    APIClient().post(
        "/api/v1/auth/email/verification/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    body = mailoutbox[0].body
    web_path = body.split("http://localhost:3000/potwierdz-email/")[1].split()[0]
    assert f"drively://potwierdz-email/{web_path}" in body


def test_no_app_link_when_no_scheme_is_configured(settings, mailoutbox):
    # A deployment with no published app sends the web link alone: a dead
    # `drively://` line is worse for its reader than no line at all.
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.MOBILE_APP_SCHEME = ""
    create_user(email="driver@example.com", password="StrongPass123!")

    APIClient().post(
        "/api/v1/auth/email/verification/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    assert "drively://" not in mailoutbox[0].body
    assert "http://localhost:3000/potwierdz-email/" in mailoutbox[0].body


def test_the_password_reset_message_also_offers_the_app(settings, mailoutbox):
    # Reversed by L26-MOB-A02: this used to assert the reset message stays
    # web-only, because the app had no form to set a new password in. It has
    # one now, so the same second line applies here.
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.MOBILE_APP_SCHEME = "drively"
    create_user(email="driver@example.com", password="StrongPass123!")

    APIClient().post(
        "/api/v1/auth/password/reset/request/",
        {"email": "driver@example.com"},
        format="json",
    )

    body = mailoutbox[0].body
    web_path = body.split("http://localhost:3000/reset-hasla/")[1].split()[0]
    assert f"drively://reset-hasla/{web_path}" in body


def test_a_tampered_verification_link_is_refused_with_its_own_message(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    user = create_user(email="tampered@example.com", password="StrongPass123!")
    request_response = authenticated_client(user).post(
        "/api/v1/auth/email/verification/request/", {}, format="json"
    )
    link = request_response.data["debugEmailVerificationUrl"].split("/potwierdz-email/", 1)[1]
    uid, _token = link.split("/", 1)

    for payload in ({"uid": uid, "token": "not-the-token"}, {"uid": "!!", "token": "x"}):
        response = APIClient().post(
            "/api/v1/auth/email/verification/confirm/", payload, format="json"
        )

        assert response.status_code == 400
        assert response.data["token"] == [
            "Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł."
        ]
    user.refresh_from_db()
    assert user.email_verified_at is None
