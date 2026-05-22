import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import UserLoginEvent

pytestmark = pytest.mark.django_db


def test_user_can_register_with_required_profile_data(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    client = APIClient()

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["email"] == "new-driver@example.com"
    assert response.data["uuid"]
    assert response.data["firstName"] == "Anna"
    assert response.data["lastName"] == "Nowak"
    assert response.data["birthDate"] == "2000-01-20"
    assert response.data["phone"] == "+48 600 700 800"
    assert response.data["termsAcceptedAt"]
    assert response.data["privacyAcceptedAt"]
    assert response.data["dataConfirmedAt"]
    assert "password" not in response.data
    assert response.data["emailVerifiedAt"] is None
    assert len(mailoutbox) == 1

    user = get_user_model().objects.get(email="new-driver@example.com")
    assert user.phone == "+48 600 700 800"
    assert str(user.birth_date) == "2000-01-20"
    assert user.terms_accepted_at is not None
    assert user.privacy_accepted_at is not None
    assert user.data_confirmed_at is not None


def test_registration_requires_terms_privacy_and_data_confirmation():
    client = APIClient()

    response = client.post(
        "/api/v1/auth/register/",
        {
            "email": "new-driver@example.com",
            "password": "StrongPass123!",
            "firstName": "Anna",
            "lastName": "Nowak",
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": False,
            "acceptTerms": False,
            "acceptPrivacy": False,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "confirmData" in response.data
    assert "acceptTerms" in response.data
    assert "acceptPrivacy" in response.data
    assert not get_user_model().objects.filter(email="new-driver@example.com").exists()


def test_authenticated_user_can_update_profile_details():
    user = get_user_model().objects.create_user(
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


def test_authenticated_user_can_change_password():
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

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
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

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
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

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


def test_authenticated_user_can_read_account_overview():
    user = get_user_model().objects.create_user(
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


def test_password_change_updates_last_password_change_timestamp():
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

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



def test_authenticated_user_can_deactivate_account():
    user = get_user_model().objects.create_user(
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
    user = get_user_model().objects.create_user(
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


def test_authenticated_user_can_read_default_notification_preferences():
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/auth/preferences/")

    assert response.status_code == 200
    assert response.data == {
        "email": True,
        "push": True,
        "sms": False,
        "lessonReminders": True,
        "examReminders": True,
        "progressUpdates": True,
        "marketing": False,
        "showLearningSection": True,
    }


def test_authenticated_user_can_update_notification_preferences():
    user = get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.patch(
        "/api/v1/auth/preferences/",
        {
            "email": False,
            "push": False,
            "sms": True,
            "lessonReminders": False,
            "examReminders": True,
            "progressUpdates": False,
            "marketing": True,
            "showLearningSection": False,
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["email"] is False
    assert response.data["push"] is False
    assert response.data["sms"] is True
    assert response.data["lessonReminders"] is False
    assert response.data["examReminders"] is True
    assert response.data["progressUpdates"] is False
    assert response.data["marketing"] is True
    assert response.data["showLearningSection"] is False

    preferences = user.notification_preferences
    assert preferences.email is False
    assert preferences.push is False
    assert preferences.sms is True
    assert preferences.lesson_reminders is False
    assert preferences.exam_reminders is True
    assert preferences.progress_updates is False
    assert preferences.marketing is True
    assert preferences.show_learning_section is False



def test_unverified_user_cannot_obtain_jwt_token():
    get_user_model().objects.create_user(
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
    assert response.data["code"] == "email_not_verified"


def test_verified_user_can_obtain_jwt_token():
    get_user_model().objects.create_user(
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


def test_public_email_verification_request_sends_generic_message(settings, mailoutbox):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    get_user_model().objects.create_user(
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


def test_password_reset_request_returns_generic_message_for_existing_user(settings, mailoutbox):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    get_user_model().objects.create_user(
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


def test_password_reset_confirm_changes_password(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    user = get_user_model().objects.create_user(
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
    user = get_user_model().objects.create_user(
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


def test_authenticated_user_can_request_email_verification_link(settings):
    settings.EMAIL_DEBUG_LINKS = True
    settings.FRONTEND_APP_URL = "http://localhost:3000"
    user = get_user_model().objects.create_user(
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
    user = get_user_model().objects.create_user(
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


def test_account_overview_reports_verified_email():
    user = get_user_model().objects.create_user(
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

def test_verified_login_creates_login_event():
    user = get_user_model().objects.create_user(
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


def test_authenticated_user_can_read_profile_security_overview():
    user = get_user_model().objects.create_user(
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
