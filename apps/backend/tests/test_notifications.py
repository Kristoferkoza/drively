import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

pytestmark = pytest.mark.django_db


def create_user(email="notifications@example.com"):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        terms_accepted_version=CURRENT_TERMS_VERSION,
        privacy_accepted_version=CURRENT_PRIVACY_VERSION,
    )


def test_user_can_list_platform_notifications_with_counts_and_channels():
    user = create_user()
    other_user = create_user("other-notifications@example.com")
    read_at = timezone.now()
    newest = UserNotification.objects.create(
        user=user,
        type=UserNotificationType.PAYMENT_DUE,
        title="Płatność wymagana",
        message="Masz nową płatność do uregulowania.",
        status=UserNotificationStatus.WARNING,
        priority=UserNotificationPriority.HIGH,
        school_name="OSK AutoStart",
        action_url="/moje-kursy",
        action_label="Sprawdź kurs",
    )
    UserNotification.objects.create(
        user=user,
        title="Przeczytane",
        message="To powiadomienie nie zwiększa licznika.",
        read_at=read_at,
    )
    UserNotification.objects.create(
        user=other_user,
        title="Cudze powiadomienie",
        message="Nie powinno trafić do odpowiedzi.",
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/auth/notifications/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert response.data["unreadCount"] == 1
    assert response.data["channels"] == ["platform", "email", "sms", "push"]
    assert [item["title"] for item in response.data["items"]] == [
        "Przeczytane",
        "Płatność wymagana",
    ]
    payment = next(item for item in response.data["items"] if item["uuid"] == str(newest.uuid))
    assert payment["read"] is False
    assert payment["schoolName"] == "OSK AutoStart"
    assert payment["actionUrl"] == "/moje-kursy"
    assert payment["deliveredChannels"] == ["platform"]


def test_notification_list_supports_status_filter_and_pagination():
    user = create_user()
    for index in range(3):
        UserNotification.objects.create(
            user=user,
            title=f"Nieprzeczytane {index}",
            message="Treść powiadomienia.",
        )
    UserNotification.objects.create(
        user=user,
        title="Przeczytane",
        message="Treść powiadomienia.",
        read_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(
        "/api/v1/auth/notifications/",
        {"status": "unread", "limit": 2, "offset": 1},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 3
    assert response.data["unreadCount"] == 3
    assert len(response.data["items"]) == 2
    assert all(item["read"] is False for item in response.data["items"])


def test_user_can_mark_single_notification_as_read():
    user = create_user()
    notification = UserNotification.objects.create(
        user=user,
        title="Do przeczytania",
        message="Treść powiadomienia.",
    )
    UserNotification.objects.create(
        user=user,
        title="Drugie do przeczytania",
        message="Treść powiadomienia.",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(f"/api/v1/auth/notifications/{notification.uuid}/read/")

    assert response.status_code == 200
    assert response.data["notification"]["read"] is True
    assert response.data["unreadCount"] == 1
    notification.refresh_from_db()
    assert notification.read_at is not None


def test_user_cannot_mark_another_users_notification_as_read():
    user = create_user()
    other_user = create_user("notification-owner@example.com")
    notification = UserNotification.objects.create(
        user=other_user,
        title="Cudze powiadomienie",
        message="Treść powiadomienia.",
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(f"/api/v1/auth/notifications/{notification.uuid}/read/")

    assert response.status_code == 404
    notification.refresh_from_db()
    assert notification.read_at is None


def test_user_can_mark_all_notifications_as_read():
    user = create_user()
    for index in range(2):
        UserNotification.objects.create(
            user=user,
            title=f"Powiadomienie {index}",
            message="Treść powiadomienia.",
        )
    UserNotification.objects.create(
        user=user,
        title="Już przeczytane",
        message="Treść powiadomienia.",
        read_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post("/api/v1/auth/notifications/read-all/")

    assert response.status_code == 200
    assert response.data == {"updatedCount": 2, "unreadCount": 0}
    assert not UserNotification.objects.filter(user=user, read_at__isnull=True).exists()


def test_notification_service_creates_delivery_rows_for_requested_channels():
    user = create_user()

    notification = create_user_notification(
        user=user,
        title="Wielokanałowe powiadomienie",
        message="Treść powiadomienia.",
        delivery_channels=[
            UserNotificationDeliveryChannel.PLATFORM,
            UserNotificationDeliveryChannel.EMAIL,
        ],
    )

    deliveries = list(
        UserNotificationDelivery.objects.filter(notification=notification).order_by("channel")
    )
    assert [(delivery.channel, delivery.status) for delivery in deliveries] == [
        (UserNotificationDeliveryChannel.EMAIL, UserNotificationDeliveryStatus.PENDING),
        (
            UserNotificationDeliveryChannel.PLATFORM,
            UserNotificationDeliveryStatus.DELIVERED,
        ),
    ]
