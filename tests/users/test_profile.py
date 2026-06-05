import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import UserLoginEvent
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_authenticated_user_can_update_profile_details():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kowalski",
        phone="+48 600 111 222",
        birth_date="2000-01-20",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/auth/me/",
        {
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": "1999-05-10",
            "phone": "+48 700 800 900",
            "avatarUrl": "https://example.com/avatar.png",
            "email": "ignored@example.com",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["uuid"] == str(user.uuid)
    assert response.data["email"] == "driver@example.com"
    assert response.data["firstName"] == "Anna"
    assert response.data["lastName"] == "Nowak"
    assert response.data["birthDate"] == "1999-05-10"
    assert response.data["phone"] == "+48 700 800 900"
    assert response.data["avatarUrl"] == "https://example.com/avatar.png"

    user.refresh_from_db()
    assert user.email == "driver@example.com"
    assert user.first_name == "Anna"
    assert user.last_name == "Nowak"
    assert str(user.birth_date) == "1999-05-10"
    assert user.phone == "+48 700 800 900"
    assert user.avatar_url == "https://example.com/avatar.png"


def test_authenticated_user_can_read_account_overview():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/auth/account/")

    assert response.status_code == 200
    assert response.data["createdAt"]
    assert response.data["status"] == "ACTIVE"
    assert response.data["verificationStatus"] == "UNVERIFIED"
    assert response.data["twoFactorEnabled"] is False
    assert response.data["lastLoginAt"] is None
    assert response.data["lastPasswordChangeAt"] is None


def test_authenticated_user_can_deactivate_account():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO"},
        format="json",
    )

    assert response.status_code == 204

    user.refresh_from_db()
    assert user.is_active is False


def test_account_deactivation_requires_confirmation_phrase():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "usuń"},
        format="json",
    )

    assert response.status_code == 400

    user.refresh_from_db()
    assert user.is_active is True


def test_account_overview_reports_verified_email():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
        email_verified_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/auth/account/")

    assert response.status_code == 200
    assert response.data["verificationStatus"] == "VERIFIED"
    assert response.data["emailVerifiedAt"] is not None


def test_authenticated_user_can_read_profile_security_overview():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    older = UserLoginEvent.objects.create(
        user=user,
        device="Safari na iPhone",
        location="Lokalizacja niedostępna",
    )
    latest = UserLoginEvent.objects.create(
        user=user,
        device="Chrome na Windows",
        location="Lokalizacja niedostępna",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/auth/profile/security/")

    assert response.status_code == 200
    assert [item["id"] for item in response.data["loginHistory"]] == [
        latest.id,
        older.id,
    ]
    assert response.data["loginHistory"][0]["current"] is True
    assert response.data["loginHistory"][1]["current"] is False
    assert response.data["loginHistory"][0]["device"] == "Chrome na Windows"
