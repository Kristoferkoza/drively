"""A password reset says nothing about who owns an address, and must not.

PANEL-03 leans on that: accepting a school's invitation verifies the address
because the link was sent to it, while an ordinary reset deliberately leaves the
address exactly as it found it. If the two ever merged, every reset would start
handing out verification, and the invitation would stop being tellable apart
from it.
"""

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


def test_resetting_a_password_leaves_the_address_unverified(settings):
    settings.EMAIL_DEBUG_LINKS = True
    client = APIClient()
    # The account shape both the roster import and the panel produce: no usable
    # password, no verified address.
    user = get_user_model().objects.create_user(
        email="wprowadzona@example.com",
        password=None,
        first_name="Lena",
        last_name="Wprowadzona",
    )

    requested = client.post(
        reverse("auth-password-reset-request"),
        {"email": user.email},
        format="json",
    )
    uid, token = requested.data["debugResetUrl"].rstrip("/").split("/")[-2:]
    confirmed = client.post(
        reverse("auth-password-reset-confirm"),
        {
            "uid": uid,
            "token": token,
            "newPassword": "NoweHaslo123!",
            "confirmPassword": "NoweHaslo123!",
        },
        format="json",
    )
    assert confirmed.status_code == 204

    user.refresh_from_db()
    assert user.has_usable_password()
    # Both halves of the answer `pilot-2026.md` §9 asked for: the reset does
    # reach an account with no usable password, and it still is not a way in,
    # because sign-in refuses on the address it never touched.
    assert user.email_verified_at is None
    signed_in = client.post(
        reverse("token-obtain-pair"),
        {"email": user.email, "password": "NoweHaslo123!"},
        format="json",
    )
    assert signed_in.status_code == 401


def test_a_reset_token_cannot_be_spent_on_the_invitation_endpoint(settings):
    settings.EMAIL_DEBUG_LINKS = True
    client = APIClient()
    # Somebody with a real account who has deliberately never verified their
    # address. Every token this project issues comes from one generator, so
    # without a guard their reset link would double as a verification they
    # never asked for.
    user = get_user_model().objects.create_user(
        email="niepotwierdzona@example.com", password="StareHaslo123!"
    )

    requested = client.post(
        reverse("auth-password-reset-request"),
        {"email": user.email},
        format="json",
    )
    uid, token = requested.data["debugResetUrl"].rstrip("/").split("/")[-2:]
    spent = client.post(
        reverse("auth-school-invitation-accept"),
        {
            "uid": uid,
            "token": token,
            "newPassword": "NoweHaslo123!",
            "confirmPassword": "NoweHaslo123!",
        },
        format="json",
    )

    assert spent.status_code == 400
    user.refresh_from_db()
    assert user.email_verified_at is None


def test_a_dead_invitation_link_speaks_of_the_invitation():
    client = APIClient()
    user = get_user_model().objects.create_user(email="zaproszona@example.com", password=None)
    payload = {
        "uid": urlsafe_base64_encode(force_bytes(user.pk)),
        "token": "not-the-token",
        "newPassword": "NoweHaslo123!",
        "confirmPassword": "NoweHaslo123!",
    }

    invited = client.post(reverse("auth-school-invitation-accept"), payload, format="json")
    reset = client.post(reverse("auth-password-reset-confirm"), payload, format="json")

    assert invited.status_code == 400
    assert invited.data["token"] == [
        "Link zaproszenia jest nieprawidłowy albo wygasł. Poproś szkołę o nowe zaproszenie."
    ]
    # The reset keeps its own wording: the person asked for that link themselves.
    assert reset.data["token"] == ["Link resetowania hasła jest nieprawidłowy albo wygasł."]
    user.refresh_from_db()
    assert user.email_verified_at is None
