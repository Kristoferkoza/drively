"""The client has to know it may open the editorial screen before it opens it.

The moderation endpoints answer `IsAdminUser`. Without this flag the web app
could only find out by being refused, and a refusal arriving as an error turns
into "not found" on the screen, which tells a learner their account is broken
rather than that the page is not for them.
"""

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from tests.helpers.api import authenticated_client

pytestmark = pytest.mark.django_db

User = get_user_model()


def create_user(**overrides):
    now = timezone.now()
    defaults = {
        "email": "learner@example.com",
        "password": "StrongPass123!",
        "terms_accepted_at": now,
        "privacy_accepted_at": now,
        "terms_accepted_version": CURRENT_TERMS_VERSION,
        "privacy_accepted_version": CURRENT_PRIVACY_VERSION,
        "data_confirmed_at": now,
        "email_verified_at": now,
    }
    defaults.update(overrides)
    password = defaults.pop("password")

    return User.objects.create_user(password=password, **defaults)


def test_a_learner_is_not_an_editor():
    user = create_user()

    response = authenticated_client(user).get("/api/v1/auth/me/")

    assert response.status_code == 200
    assert response.data["isEditor"] is False


def test_a_staff_account_is_an_editor():
    user = create_user(email="editor@example.com", is_staff=True)

    response = authenticated_client(user).get("/api/v1/auth/me/")

    assert response.status_code == 200
    assert response.data["isEditor"] is True


def test_the_flag_cannot_be_granted_by_the_client():
    user = create_user(email="climber@example.com")

    response = authenticated_client(user).patch(
        "/api/v1/auth/me/", {"isEditor": True}, format="json"
    )

    assert response.status_code == 200
    user.refresh_from_db()
    assert user.is_staff is False
    assert response.data["isEditor"] is False
