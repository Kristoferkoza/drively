import pytest
from rest_framework.test import APIClient

from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_authenticated_user_can_read_default_notification_preferences():
    user = create_user(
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
    user = create_user(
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
