import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import UserLoginEvent
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_unverified_user_cannot_obtain_jwt_token():
    create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/token/",
        {"email": "driver@example.com", "password": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 401
    assert response.data["codes"]["detail"] == "email_not_verified"


def test_verified_user_can_obtain_jwt_token():
    create_user(
        email="driver@example.com",
        password="StrongPass123!",
        email_verified_at=timezone.now(),
    )
    client = APIClient()

    response = client.post(
        "/api/v1/auth/token/",
        {"email": "driver@example.com", "password": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["access"]
    assert response.data["refresh"]


def test_verified_login_creates_login_event():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
        email_verified_at=timezone.now(),
    )
    client = APIClient(HTTP_USER_AGENT="Mozilla/5.0 (Windows NT 10.0) Chrome/123.0")

    response = client.post(
        "/api/v1/auth/token/",
        {"email": "driver@example.com", "password": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 200
    event = UserLoginEvent.objects.get(user=user)
    assert event.device == "Chrome na Windows"
    assert event.location


def test_token_refresh_blocked_for_unverified_user_does_not_leak_email():
    user = create_user(
        email="refresh-leak@example.com",
        password="StrongPass123!",
        email_verified_at=timezone.now(),
    )
    client = APIClient()
    token_response = client.post(
        "/api/v1/auth/token/",
        {"email": "refresh-leak@example.com", "password": "StrongPass123!"},
        format="json",
    )
    assert token_response.status_code == 200
    refresh_token = token_response.data["refresh"]

    user.email_verified_at = None
    user.save(update_fields=["email_verified_at"])

    response = client.post(
        "/api/v1/auth/token/refresh/",
        {"refresh": refresh_token},
        format="json",
    )

    assert response.status_code == 401
    assert response.data["codes"] == "email_not_verified"
    assert "email" not in response.data
