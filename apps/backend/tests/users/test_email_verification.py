from functools import partial

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from apps.users.emails import (
    send_email_verification_message,
    send_password_reset_message,
    send_school_invitation_message,
)
from apps.users.models import (
    EmailSuppression,
    EmailSuppressionReason,
    EmailSuppressionSource,
)
from tests.helpers.api import authenticated_client
from tests.helpers.throttling import throttle_rate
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
    """The same enumeration-safety fix as the password reset endpoint."""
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


def test_a_public_request_for_a_verified_address_answers_like_an_unknown_one(mailoutbox):
    create_user(email="verified@example.com", email_verified_at=timezone.now())
    client = APIClient()

    verified = client.post(
        "/api/v1/auth/email/verification/request/",
        {"email": "verified@example.com"},
        format="json",
    )
    unknown = client.post(
        "/api/v1/auth/email/verification/request/",
        {"email": "nobody@example.com"},
        format="json",
    )

    assert verified.status_code == unknown.status_code == 200
    assert verified.data == unknown.data
    assert len(mailoutbox) == 0


def test_the_account_holder_is_told_the_address_is_already_verified():
    user = create_user(email="verified@example.com", email_verified_at=timezone.now())

    response = authenticated_client(user).post(
        "/api/v1/auth/email/verification/request/", {}, format="json"
    )

    assert response.status_code == 200
    assert response.data == {"detail": "Adres e-mail jest już potwierdzony."}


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
    """The journey without a browser: the web link stays first, and the app link is a second line
    carrying the same uid and token.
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


@throttle_rate("email_verify_confirm_uid", "2/min")
def test_the_confirm_counts_token_guesses_per_account_whatever_the_uid_spelling():
    user = create_user(email="verify-budget@example.com", password="StrongPass123!")
    # "01" reads as the same account, so a leading zero must not open a fresh budget.
    spellings = [urlsafe_base64_encode(force_bytes(pk)) for pk in (user.pk, f"0{user.pk}")]
    client = APIClient()

    answers = [
        client.post(
            reverse("auth-email-verification-confirm"),
            {"uid": uid, "token": "zly-token"},
            format="json",
        ).status_code
        for uid in (spellings[0], spellings[0], spellings[1])
    ]

    assert spellings[0] != spellings[1]
    assert answers == [400, 400, 429]


@pytest.mark.parametrize("known", [True, False], ids=["unverified-account", "no-account"])
@throttle_rate("email_verify_email", "1/min")
def test_the_verification_request_mails_one_address_a_bounded_number_of_times(
    settings, mailoutbox, known
):
    """Counted per address whether it has an account or not, so the 429 tells nobody which."""
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    if known:
        create_user(email="resend@example.com")
    client = APIClient()

    answers = [
        client.post(
            reverse("auth-email-verification-request"),
            {"email": "resend@example.com"},
            format="json",
            REMOTE_ADDR=address,
        ).status_code
        for address in ("198.51.100.1", "198.51.100.2")
    ]

    assert answers == [200, 429]
    assert len(mailoutbox) == (1 if known else 0)


@pytest.mark.parametrize(
    ("typed", "sent"),
    [("RESEND@Example.com", 1), ("re" + chr(0x17F) + "end@example.com", 0)],
    ids=["case-twin", "long-s"],
)
def test_the_verification_request_matches_the_stored_address_exactly(
    settings, mailoutbox, typed, sent
):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    create_user(email="resend@example.com")

    response = APIClient().post(
        reverse("auth-email-verification-request"), {"email": typed}, format="json"
    )

    assert response.status_code == 200
    assert len(mailoutbox) == sent


def _pair(url):
    return dict(zip(("uid", "token"), url.rstrip("/").split("/")[-2:], strict=True))


LINKS = {
    "verification": (send_email_verification_message, ["auth-email-verification-confirm"]),
    "reset": (
        send_password_reset_message,
        ["auth-password-reset-confirm", "auth-password-reset-check"],
    ),
    "invitation": (
        partial(send_school_invitation_message, school_name="OSK Jeden Cel"),
        ["auth-school-invitation-accept", "auth-school-invitation-check"],
    ),
}
CROSSED = [
    (link, endpoint)
    for link in LINKS
    for other, (_send, endpoints) in LINKS.items()
    if other != link
    for endpoint in endpoints
]


@pytest.mark.parametrize(("link", "endpoint"), CROSSED)
def test_an_account_link_opens_only_the_endpoints_of_its_purpose(settings, link, endpoint):
    """One generator used to sign every account link, so a verification pair set a password."""
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    user = get_user_model().objects.create_user(email="one-purpose@example.com", password=None)
    send, _endpoints = LINKS[link]
    pair = _pair(send(user))

    response = APIClient().post(
        reverse(endpoint),
        {**pair, "newPassword": "NoweHaslo123!", "confirmPassword": "NoweHaslo123!"},
        format="json",
    )

    assert response.status_code == 400
    assert "invalid_token" in str(response.data["codes"])
    user.refresh_from_db()
    assert not user.has_usable_password()
    assert user.email_verified_at is None
