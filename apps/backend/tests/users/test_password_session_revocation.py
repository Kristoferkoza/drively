"""Changing or resetting a password takes existing sessions back.

Rewriting the password hash alone left the refresh token issued before the
change working until it expired on its own, so the remediation a user performs
precisely because someone else has their session changed nothing for that
someone else.
"""

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_user

pytestmark = pytest.mark.django_db

REFRESH_URL = "/api/v1/auth/token/refresh/"
CHANGE_URL = "/api/v1/auth/password/change/"

PASSWORD = "StrongPass123!"
NEW_PASSWORD = "EvenStronger456!"


def _user():
    user = create_user("session-owner@example.com", first_name="Ewa", last_name="Sesja")
    user.set_password(PASSWORD)
    user.is_active = True
    user.save()
    return user


def test_password_change_revokes_an_existing_refresh_token():
    user = _user()
    stolen = str(RefreshToken.for_user(user))

    client = authenticated_client(user)
    response = client.post(
        CHANGE_URL,
        {
            "currentPassword": PASSWORD,
            "newPassword": NEW_PASSWORD,
            "confirmPassword": NEW_PASSWORD,
        },
        format="json",
    )
    assert response.status_code == 204

    refreshed = APIClient().post(REFRESH_URL, {"refresh": stolen}, format="json")
    assert refreshed.status_code == 401


def test_password_reset_revokes_an_existing_refresh_token():
    from django.contrib.auth.tokens import default_token_generator
    from django.utils.encoding import force_bytes
    from django.utils.http import urlsafe_base64_encode

    user = _user()
    stolen = str(RefreshToken.for_user(user))

    response = APIClient().post(
        "/api/v1/auth/password/reset/confirm/",
        {
            "uid": urlsafe_base64_encode(force_bytes(user.pk)),
            "token": default_token_generator.make_token(user),
            "newPassword": NEW_PASSWORD,
            "confirmPassword": NEW_PASSWORD,
        },
        format="json",
    )
    assert response.status_code == 204

    refreshed = APIClient().post(REFRESH_URL, {"refresh": stolen}, format="json")
    assert refreshed.status_code == 401
