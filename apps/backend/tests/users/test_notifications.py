import pytest

from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_authenticated_user_can_read_default_notification_preferences():
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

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
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)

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


def test_giving_marketing_consent_stamps_when_and_which_version():
    """QA-MAIL-004: a boolean alone does not demonstrate consent (art. 7 GDPR)."""
    user = create_user(email="consenting@example.com", password="StrongPass123!")
    client = authenticated_client(user)

    response = client.patch(
        "/api/v1/auth/preferences/",
        {"marketing": True},
        format="json",
    )

    assert response.status_code == 200
    preferences = user.notification_preferences
    assert preferences.marketing is True
    assert preferences.marketing_consent_at is not None
    assert preferences.marketing_consent_version == "1.0"
    assert preferences.marketing_consent_withdrawn_at is None


def test_withdrawing_marketing_consent_leaves_a_trace_and_keeps_the_original_grant():
    """QA-MAIL-004: withdrawal must not erase when and what was originally agreed to."""
    user = create_user(email="withdrawing@example.com", password="StrongPass123!")
    client = authenticated_client(user)
    client.patch("/api/v1/auth/preferences/", {"marketing": True}, format="json")
    user.notification_preferences.refresh_from_db()
    granted_at = user.notification_preferences.marketing_consent_at

    response = client.patch(
        "/api/v1/auth/preferences/",
        {"marketing": False},
        format="json",
    )

    assert response.status_code == 200
    preferences = user.notification_preferences
    preferences.refresh_from_db()
    assert preferences.marketing is False
    assert preferences.marketing_consent_at == granted_at
    assert preferences.marketing_consent_version == "1.0"
    assert preferences.marketing_consent_withdrawn_at is not None


def test_saving_an_unrelated_preference_does_not_touch_marketing_consent():
    """Only a real transition stamps the record, not every PATCH that passes marketing=True unchanged."""
    user = create_user(email="unrelated@example.com", password="StrongPass123!")
    client = authenticated_client(user)
    client.patch("/api/v1/auth/preferences/", {"marketing": True}, format="json")
    user.notification_preferences.refresh_from_db()
    first_stamp = user.notification_preferences.marketing_consent_at

    client.patch(
        "/api/v1/auth/preferences/",
        {"marketing": True, "lessonReminders": False},
        format="json",
    )

    preferences = user.notification_preferences
    preferences.refresh_from_db()
    assert preferences.marketing_consent_at == first_stamp
    assert preferences.lesson_reminders is False
