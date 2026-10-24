from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZonePostKind,
)
from apps.driver_zone.models import DriverZoneLegalUpdateSubscription
from apps.driver_zone.services.legal_update_subscriptions import (
    notify_driver_zone_legal_update_subscription,
)
from apps.users.models import (
    UserNotification,
    UserNotificationPriority,
    UserNotificationType,
)
from apps.users.services.anonymization import anonymize_user
from tests.driver_zone.helpers import authenticated_client, create_post, create_user

pytestmark = pytest.mark.django_db


def test_user_can_create_and_list_legal_update_subscriptions():
    user = create_user(email="legal-sub-owner@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/legal-update-subscriptions/",
        {
            "name": "Kat. B i ważne zmiany",
            "city": "Warszawa",
            "licenseCategory": "b",
            "legalScope": DriverZoneLegalUpdateScope.LOCAL,
            "legalImpactLevel": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
            "importantOnly": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["name"] == "Kat. B i ważne zmiany"
    assert response.data["licenseCategory"] == "B"
    assert response.data["importantOnly"] is True
    assert response.data["isActive"] is True

    list_response = client.get("/api/v1/driver-zone/legal-update-subscriptions/")

    assert list_response.status_code == 200
    assert list_response.data["items"][0]["uuid"] == response.data["uuid"]


def test_legal_update_subscription_requires_at_least_one_filter():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/legal-update-subscriptions/",
        {"name": "Za szerokie powiadomienie"},
        format="json",
    )

    assert response.status_code == 400
    assert "co najmniej jeden warunek" in response.data["nonFieldErrors"][0]


def test_a_license_category_longer_than_its_column_is_refused():
    response = authenticated_client().post(
        "/api/v1/driver-zone/legal-update-subscriptions/",
        {"name": "Za długa kategoria", "licenseCategory": "B" * 11},
        format="json",
    )

    assert response.status_code == 400
    assert "nie więcej niż 10" in response.data["licenseCategory"][0]
    assert not DriverZoneLegalUpdateSubscription.objects.exists()


def test_user_can_disable_own_legal_update_subscription():
    user = create_user(email="legal-sub-disable@example.com")
    subscription = DriverZoneLegalUpdateSubscription.objects.create(
        user=user,
        name="Aktywne powiadomienie",
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
    )
    client = authenticated_client(user)

    response = client.patch(
        f"/api/v1/driver-zone/legal-update-subscriptions/{subscription.uuid}/",
        {"isActive": False},
        format="json",
    )

    assert response.status_code == 200
    subscription.refresh_from_db()
    assert subscription.is_active is False


def test_user_cannot_access_someone_elses_legal_update_subscription():
    owner = create_user(email="legal-sub-real-owner@example.com")
    other_user = create_user(email="legal-sub-other-user@example.com")
    subscription = DriverZoneLegalUpdateSubscription.objects.create(
        user=owner,
        name="Cudze powiadomienie",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
    )
    client = authenticated_client(other_user)

    response = client.patch(
        f"/api/v1/driver-zone/legal-update-subscriptions/{subscription.uuid}/",
        {"isActive": False},
        format="json",
    )

    assert response.status_code == 404


def test_legal_update_subscription_command_creates_single_matching_notification():
    user = create_user(email="legal-sub-command@example.com")
    DriverZoneLegalUpdateSubscription.objects.create(
        user=user,
        name="Ważne dla kursantów kat. B",
        license_category="B",
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        important_only=True,
        last_notified_at=timezone.now() - timedelta(days=1),
    )
    matching_post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Nowy komunikat WORD dla kat. B",
        city="Warszawa",
        license_category="B",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        is_legal_alert=True,
        legal_alert_expires_at=timezone.now() + timedelta(days=5),
        published_at=timezone.now() - timedelta(hours=2),
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zmiana dla kierowców zawodowych",
        license_category="C+E",
        legal_impact_level=(DriverZoneLegalImpactLevel.IMPORTANT_FOR_PROFESSIONAL_DRIVERS),
        is_legal_alert=True,
        legal_alert_expires_at=timezone.now() + timedelta(days=5),
        published_at=timezone.now() - timedelta(hours=1),
    )

    call_command("notify_driver_zone_legal_updates")
    call_command("notify_driver_zone_legal_updates")

    notifications = UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.DRIVER_ZONE_LEGAL_UPDATE,
    )
    assert notifications.count() == 1
    notification = notifications.get()
    assert notification.message == (
        "Do powiadomienia „Ważne dla kursantów kat. B” pasuje nowa aktualność prawna. "
        f"To ważny alert prawny. Tytuł: „{matching_post.title}”."
    )
    assert notification.priority == "high"
    assert notification.status == "warning"
    assert notification.action_url == (
        "/strefa-kierowcy/aktualnosci?kategoria=B&poziomWplywu=IMPORTANT_FOR_LEARNERS&alerty=1"
    )


def test_inactive_legal_update_subscription_does_not_create_notification():
    user = create_user(email="legal-sub-inactive@example.com")
    DriverZoneLegalUpdateSubscription.objects.create(
        user=user,
        name="Nieaktywne powiadomienie",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        is_active=False,
        last_notified_at=timezone.now() - timedelta(days=1),
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Nowa zmiana krajowa",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        published_at=timezone.now() - timedelta(hours=2),
    )

    call_command("notify_driver_zone_legal_updates")

    assert not UserNotification.objects.filter(user=user).exists()


def create_national_subscription(user, *, last_notified_at):
    return DriverZoneLegalUpdateSubscription.objects.create(
        user=user,
        name="Zmiany krajowe",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        last_notified_at=last_notified_at,
    )


def create_national_update(title, *, published_at):
    return create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title=title,
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        published_at=published_at,
    )


def legal_update_notifications(user):
    return UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.DRIVER_ZONE_LEGAL_UPDATE,
    )


def test_an_entry_published_during_a_run_is_sent_by_the_next_run_only():
    user = create_user(email="legal-sub-mid-run@example.com")
    run_started_at = timezone.now() - timedelta(minutes=30)
    subscription = create_national_subscription(
        user, last_notified_at=run_started_at - timedelta(days=1)
    )
    create_national_update(
        "Opublikowane w trakcie przebiegu",
        published_at=run_started_at + timedelta(minutes=10),
    )

    sent = notify_driver_zone_legal_update_subscription(
        subscription=subscription, now=run_started_at
    )

    assert sent is False
    subscription.refresh_from_db()
    assert subscription.last_notified_at == run_started_at

    call_command("notify_driver_zone_legal_updates")
    call_command("notify_driver_zone_legal_updates")

    assert legal_update_notifications(user).count() == 1


def test_a_run_older_than_the_mark_sends_nothing_and_keeps_the_mark():
    user = create_user(email="legal-sub-late-run@example.com")
    mark = timezone.now()
    subscription = create_national_subscription(user, last_notified_at=mark)
    create_national_update("Już wysłane", published_at=mark - timedelta(hours=1))

    sent = notify_driver_zone_legal_update_subscription(
        subscription=subscription, now=mark - timedelta(minutes=5)
    )

    assert sent is False
    assert not legal_update_notifications(user).exists()
    subscription.refresh_from_db()
    assert subscription.last_notified_at == mark


def test_an_anonymised_account_is_not_notified():
    user = create_user(email="legal-sub-anonymised@example.com")
    create_national_subscription(user, last_notified_at=timezone.now() - timedelta(days=1))
    create_national_update("Zmiana po usunięciu konta", published_at=timezone.now())
    anonymize_user(user)

    call_command("notify_driver_zone_legal_updates")

    assert not legal_update_notifications(user).exists()


def create_national_alert(title, *, expires_in, published_at):
    return create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title=title,
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        is_legal_alert=True,
        legal_alert_expires_at=timezone.now() + expires_in,
        published_at=published_at,
    )


def test_an_expired_legal_alert_does_not_make_the_notification_important():
    user = create_user(email="legal-sub-expired-alert@example.com")
    create_national_subscription(user, last_notified_at=timezone.now() - timedelta(days=1))
    create_national_alert(
        "Alert, który już wygasł",
        expires_in=-timedelta(hours=1),
        published_at=timezone.now() - timedelta(hours=2),
    )

    call_command("notify_driver_zone_legal_updates")

    notification = legal_update_notifications(user).get()
    assert notification.title == "Nowe aktualności prawne w Strefie kierowcy"
    assert notification.priority == UserNotificationPriority.MEDIUM


def test_an_active_alert_beyond_the_previewed_titles_still_makes_the_notification_important():
    user = create_user(email="legal-sub-alert-beyond-preview@example.com")
    create_national_subscription(user, last_notified_at=timezone.now() - timedelta(days=1))
    create_national_alert(
        "Alert wciąż aktywny",
        expires_in=timedelta(days=5),
        published_at=timezone.now() - timedelta(hours=5),
    )
    for hours in (1, 2, 3):
        create_national_alert(
            f"Wygasły alert {hours}",
            expires_in=-timedelta(minutes=10),
            published_at=timezone.now() - timedelta(hours=hours),
        )

    call_command("notify_driver_zone_legal_updates")

    notification = legal_update_notifications(user).get()
    assert notification.title == "Ważna zmiana prawna w Strefie kierowcy"
    assert notification.message.startswith(
        "Nowe aktualności prawne pasujące do powiadomienia „Zmiany krajowe”: 4. "
        "Wśród nich jest ważny alert prawny. Najnowsze: "
    )
    assert notification.priority == UserNotificationPriority.HIGH
