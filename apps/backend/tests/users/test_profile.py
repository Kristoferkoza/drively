from datetime import date
from io import BytesIO

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from apps.common.image_uploads import PROFILE_AVATAR_UPLOAD
from apps.users.models import UserLoginEvent
from apps.users.serializers.birth_date import MAX_BIRTH_AGE_YEARS
from tests.helpers.api import authenticated_client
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
    client = authenticated_client(user)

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
    assert response.data["avatarUrl"] == ""

    user.refresh_from_db()
    assert user.email == "driver@example.com"
    assert user.first_name == "Anna"
    assert user.last_name == "Nowak"
    assert str(user.birth_date) == "1999-05-10"
    assert user.phone == "+48 700 800 900"
    assert user.avatar_url == ""


def test_authenticated_user_cannot_set_birth_date_older_than_typo_guard():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kowalski",
        phone="+48 600 111 222",
        birth_date="2000-01-20",
    )
    client = authenticated_client(user)
    too_old_birth_date = date(
        timezone.localdate().year - MAX_BIRTH_AGE_YEARS - 1,
        1,
        1,
    )

    response = client.patch(
        "/api/v1/auth/me/",
        {
            "birthDate": too_old_birth_date.isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["birthDate"][0] == (
        f"Podaj datę urodzenia nie starszą niż {MAX_BIRTH_AGE_YEARS} lat."
    )

    user.refresh_from_db()
    assert str(user.birth_date) == "2000-01-20"


def test_authenticated_user_can_read_account_overview():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/auth/account/")

    assert response.status_code == 200
    assert response.data["createdAt"]
    assert response.data["status"] == "ACTIVE"
    assert response.data["verificationStatus"] == "UNVERIFIED"
    assert response.data["twoFactorEnabled"] is False
    assert response.data["lastLoginAt"] is None
    assert response.data["lastPasswordChangeAt"] is None


def test_authenticated_user_can_erase_account():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO", "currentPassword": "StrongPass123!"},
        format="json",
    )

    assert response.status_code == 204

    user.refresh_from_db()
    assert user.is_active is False
    # The request erases rather than deactivates, so the address goes back into
    # circulation and the same person can sign up again.
    assert user.anonymized_at is not None
    assert user.email != "driver@example.com"


def test_account_deactivation_requires_current_password_for_password_users():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO"},
        format="json",
    )

    assert response.status_code == 400
    assert "currentPassword" in response.data
    assert response.data["codes"] == {"currentPassword": ["current_password_required"]}

    user.refresh_from_db()
    assert user.is_active is True


def test_account_deactivation_rejects_wrong_password():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO", "currentPassword": "WrongPass999!"},
        format="json",
    )

    assert response.status_code == 400
    assert "currentPassword" in response.data

    user.refresh_from_db()
    assert user.is_active is True


def test_social_account_without_password_can_deactivate_without_password():
    user = create_user(
        email="social@example.com",
        password="StrongPass123!",
    )
    user.set_unusable_password()
    user.save(update_fields=["password"])
    client = authenticated_client(user)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO"},
        format="json",
    )

    assert response.status_code == 204

    user.refresh_from_db()
    assert user.is_active is False


def test_a_profile_edit_cannot_clear_the_name():
    user = create_user(
        email="keeps-name@example.com",
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kowalski",
    )
    client = authenticated_client(user)

    cleared = client.patch("/api/v1/auth/me/", {"firstName": "", "lastName": "  "}, format="json")
    phone_only = client.patch("/api/v1/auth/me/", {"phone": "+48 600 111 333"}, format="json")

    assert cleared.status_code == 400
    assert cleared.data["firstName"] == ["Imię jest wymagane."]
    assert cleared.data["lastName"] == ["Nazwisko jest wymagane."]
    assert phone_only.status_code == 200
    user.refresh_from_db()
    assert (user.first_name, user.last_name) == ("Jan", "Kowalski")


def test_profile_says_whether_the_account_has_a_password():
    user = create_user(email="has-password@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    with_password = client.get("/api/v1/auth/me/")
    user.set_unusable_password()
    user.save(update_fields=["password"])
    without_password = client.get("/api/v1/auth/me/")

    assert with_password.status_code == 200
    assert with_password.data["hasPassword"] is True
    assert without_password.status_code == 200
    assert without_password.data["hasPassword"] is False


def test_account_deactivation_requires_confirmation_phrase():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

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
    client = authenticated_client(user)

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
    client = authenticated_client(user)

    response = client.get("/api/v1/auth/profile/security/")

    assert response.status_code == 200
    assert [item["id"] for item in response.data["loginHistory"]] == [
        latest.id,
        older.id,
    ]
    assert response.data["loginHistory"][0]["device"] == "Chrome na Windows"
    # No token, so no session claims to be the current one. This used to say the
    # newest row was current, which is what L26-SEC-12 removes: unknown is the
    # honest answer, and "the latest login is you" was a wrong one.
    assert all(item["current"] is False for item in response.data["loginHistory"])


def sign_in(email, password="StrongPass123!"):
    return APIClient().post(
        "/api/v1/auth/token/",
        {"email": email, "password": password},
        format="json",
    )


def test_the_current_session_is_the_one_asking_not_the_newest_login():
    """L26-SEC-12, the reproduction from the audit of 2026-08-01.

    Two sign-ins, then the security screen read with the token from the *first*
    one. The screen exists to make a foreign login stand out, and marking the
    newest row as "current" described exactly that foreign login as the
    reader's own.
    """

    user = create_user(email="driver@example.com", password="StrongPass123!")
    user.email_verified_at = timezone.now()
    user.save(update_fields=["email_verified_at"])

    first = sign_in(user.email)
    second = sign_in(user.email)
    assert first.status_code == 200
    assert second.status_code == 200

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {first.data['access']}")
    response = client.get("/api/v1/auth/profile/security/")

    history = response.data["loginHistory"]
    assert response.status_code == 200
    assert len(history) == 2
    # Newest first, so the reader's own session is the second row.
    assert history[0]["current"] is False
    assert history[1]["current"] is True


def test_the_recorded_address_comes_from_the_socket_not_the_client(settings):
    """L26-SEC-12: an attacker must not get to write the security log.

    The address used to be read from X-Forwarded-For, which the caller writes.
    Someone signing in from anywhere could name the victim's address, and the one
    screen built to expose a foreign login would have corroborated them.
    """

    user = create_user(email="driver@example.com", password="StrongPass123!")
    user.email_verified_at = timezone.now()
    user.save(update_fields=["email_verified_at"])

    APIClient().post(
        "/api/v1/auth/token/",
        {"email": user.email, "password": "StrongPass123!"},
        format="json",
        HTTP_X_FORWARDED_FOR="203.0.113.9",
        REMOTE_ADDR="198.51.100.4",
    )

    event = UserLoginEvent.objects.get(user=user)
    assert event.ip_address == "198.51.100.4"


def test_a_refreshed_access_token_still_knows_its_session():
    """The claim rides the refresh token, so it survives a rotation.

    Without this the flag would be right for fifteen minutes and then quietly
    become false for everyone, which is the same silent wrongness in a slower form.
    """

    user = create_user(email="driver@example.com", password="StrongPass123!")
    user.email_verified_at = timezone.now()
    user.save(update_fields=["email_verified_at"])
    signed_in = sign_in(user.email)

    refreshed = APIClient().post(
        "/api/v1/auth/token/refresh/",
        {"refresh": signed_in.data["refresh"]},
        format="json",
    )
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {refreshed.data['access']}")
    response = client.get("/api/v1/auth/profile/security/")

    assert refreshed.status_code == 200
    assert [item["current"] for item in response.data["loginHistory"]] == [True]


def create_uploaded_image(name="avatar.png", size=(700, 700), content_type="image/png"):
    buffer = BytesIO()
    Image.new("RGB", size, color=(30, 80, 120)).save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type=content_type)


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_authenticated_user_can_upload_profile_avatar():
    cache.clear()
    user = create_user(email="avatar@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/me/avatar/",
        {"image": create_uploaded_image()},
        format="multipart",
    )

    assert response.status_code == 200
    assert response.data["avatarUrl"].endswith(".webp")
    # One change no longer spends the whole allowance: the limit is five a day,
    # so the client is told there is still room.
    assert response.data["mediaLimits"]["avatar"]["available"] is True
    assert "profile-avatars" in response.data["avatarUrl"]

    user.refresh_from_db()
    assert user.avatar_url == response.data["avatarUrl"]


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_profile_avatar_upload_rejects_non_image_file():
    cache.clear()
    user = create_user(email="avatar-invalid@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/me/avatar/",
        {"image": SimpleUploadedFile("avatar.txt", b"not-an-image", content_type="text/plain")},
        format="multipart",
    )

    assert response.status_code == 400
    assert user.avatar_url == ""


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_profile_avatar_upload_rejects_oversized_file():
    cache.clear()
    user = create_user(email="avatar-too-large@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/me/avatar/",
        {
            "image": SimpleUploadedFile(
                "avatar.png",
                b"x" * (PROFILE_AVATAR_UPLOAD.max_file_size + 1),
                content_type="image/png",
            )
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert "image" in response.data


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_profile_avatar_upload_rejects_corrupted_image():
    cache.clear()
    user = create_user(email="avatar-corrupted@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/me/avatar/",
        {
            "image": SimpleUploadedFile(
                "avatar.png",
                b"not-a-real-png",
                content_type="image/png",
            )
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert "image" in response.data


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_profile_avatar_upload_is_limited_to_five_changes_per_day():
    cache.clear()
    user = create_user(email="avatar-throttle@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    accepted = [
        client.post(
            "/api/v1/auth/me/avatar/",
            {"image": create_uploaded_image(f"change-{index}.png")},
            format="multipart",
        )
        for index in range(5)
    ]
    status_response = client.get("/api/v1/auth/me/")
    sixth_response = client.post(
        "/api/v1/auth/me/avatar/",
        {"image": create_uploaded_image("sixth.png")},
        format="multipart",
    )

    assert [response.status_code for response in accepted] == [200] * 5
    assert status_response.data["mediaLimits"]["avatar"]["available"] is False
    assert sixth_response.status_code == 429
    assert sixth_response.data["detail"] == (
        "Zdjęcie profilowe było ostatnio często zmieniane. "
        "Kolejna zmiana będzie możliwa po odnowieniu limitu pięciu zmian "
        "na dobę."
    )
    assert sixth_response.data["mediaLimit"]["available"] is False
    assert sixth_response.data["mediaLimit"]["retryAfterSeconds"] > 0
    assert sixth_response.data["mediaLimit"]["availableAt"] is not None
    assert int(sixth_response.headers["Retry-After"]) > 0


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_deleting_a_profile_avatar_is_not_rate_limited():
    # Four in a row used to answer 429 on the last one, with nothing in the
    # interface having said a delete limit existed.
    cache.clear()
    user = create_user(
        email="avatar-delete-throttle@example.com",
        password="StrongPass123!",
        avatar_url="/media/profile-avatars/demo/avatar.webp",
    )
    client = authenticated_client(user)

    responses = [client.delete("/api/v1/auth/me/avatar/") for _ in range(4)]

    assert [response.status_code for response in responses] == [200] * 4


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-profile")
def test_authenticated_user_can_delete_profile_avatar():
    cache.clear()
    user = create_user(
        email="avatar-delete@example.com",
        password="StrongPass123!",
        avatar_url="/media/profile-avatars/demo/avatar.webp",
    )
    client = authenticated_client(user)

    response = client.delete("/api/v1/auth/me/avatar/")

    assert response.status_code == 200
    assert response.data["avatarUrl"] == ""
    assert response.data["mediaLimits"]["avatar"]["available"] is True

    user.refresh_from_db()
    assert user.avatar_url == ""
