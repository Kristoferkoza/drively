from datetime import date, timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.driver_zone.choices import DriverZoneReminderType
from apps.driver_zone.models import DriverZoneReminder
from apps.driver_zone.services.reminders import add_months
from apps.users.models import UserNotification, UserNotificationType
from tests.driver_zone.helpers import authenticated_client, create_user

pytestmark = pytest.mark.django_db


def test_user_can_create_and_list_driver_zone_reminders():
    user = create_user(email="reminder-owner@example.com")
    client = authenticated_client(user)
    due_date = timezone.localdate() + timedelta(days=30)

    response = client.post(
        "/api/v1/driver-zone/reminders/",
        {
            "title": "OC auta",
            "reminderType": DriverZoneReminderType.OC_INSURANCE,
            "dueDate": due_date.isoformat(),
            "notifyDaysBefore": 14,
            "repeatIntervalMonths": 12,
            "note": "Sprawdzić ofertę ubezpieczenia tydzień wcześniej.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["title"] == "OC auta"
    assert response.data["reminderType"] == DriverZoneReminderType.OC_INSURANCE
    assert response.data["notifyDaysBefore"] == 14
    assert response.data["repeatIntervalMonths"] == 12
    assert response.data["isActive"] is True
    assert response.data["completedAt"] is None

    list_response = client.get("/api/v1/driver-zone/reminders/")

    assert list_response.status_code == 200
    assert list_response.data["items"][0]["uuid"] == response.data["uuid"]


def test_user_can_complete_own_driver_zone_reminder():
    user = create_user(email="reminder-complete@example.com")
    reminder = DriverZoneReminder.objects.create(
        user=user,
        title="Przegląd auta",
        reminder_type=DriverZoneReminderType.TECHNICAL_INSPECTION,
        due_date=timezone.localdate() + timedelta(days=2),
    )
    client = authenticated_client(user)

    response = client.patch(
        f"/api/v1/driver-zone/reminders/{reminder.uuid}/",
        {"isCompleted": True},
        format="json",
    )

    assert response.status_code == 200
    reminder.refresh_from_db()
    assert reminder.completed_at is not None
    assert reminder.is_active is False


def test_completing_recurring_driver_zone_reminder_schedules_next_due_date():
    user = create_user(email="reminder-recurring@example.com")
    reminder = DriverZoneReminder.objects.create(
        user=user,
        title="Sezonowa wymiana opon",
        reminder_type=DriverZoneReminderType.TIRE_CHANGE,
        due_date=timezone.localdate(),
        notify_days_before=14,
        repeat_interval_months=6,
        last_notified_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.patch(
        f"/api/v1/driver-zone/reminders/{reminder.uuid}/",
        {"isCompleted": True},
        format="json",
    )

    assert response.status_code == 200
    reminder.refresh_from_db()
    assert reminder.completed_at is None
    assert reminder.is_active is True
    assert reminder.last_notified_at is None
    assert reminder.due_date.month == (timezone.localdate().month + 5) % 12 + 1


def test_user_cannot_access_someone_elses_driver_zone_reminder():
    owner = create_user(email="reminder-real-owner@example.com")
    other_user = create_user(email="reminder-other@example.com")
    reminder = DriverZoneReminder.objects.create(
        user=owner,
        title="Cudze OC",
        reminder_type=DriverZoneReminderType.OC_INSURANCE,
        due_date=timezone.localdate() + timedelta(days=5),
    )
    client = authenticated_client(other_user)

    response = client.patch(
        f"/api/v1/driver-zone/reminders/{reminder.uuid}/",
        {"isActive": False},
        format="json",
    )

    assert response.status_code == 404


def test_driver_zone_reminder_command_creates_single_deadline_notification():
    user = create_user(email="reminder-command@example.com")
    reminder = DriverZoneReminder.objects.create(
        user=user,
        title="OC samochodu",
        reminder_type=DriverZoneReminderType.OC_INSURANCE,
        due_date=timezone.localdate() + timedelta(days=3),
        notify_days_before=7,
    )

    call_command("notify_driver_zone_reminders")
    call_command("notify_driver_zone_reminders")

    notifications = UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.DEADLINE_REMINDER,
    )
    assert notifications.count() == 1
    notification = notifications.get()
    assert reminder.title in notification.title
    assert "za 3 dni" in notification.message
    assert notification.action_url == "/strefa-kierowcy/po-zdaniu/przypomnienia"


def test_driver_zone_reminder_command_skips_inactive_and_completed_reminders():
    user = create_user(email="reminder-skipped@example.com")
    due_date = timezone.localdate() + timedelta(days=2)
    DriverZoneReminder.objects.create(
        user=user,
        title="Wstrzymane OC",
        reminder_type=DriverZoneReminderType.OC_INSURANCE,
        due_date=due_date,
        notify_days_before=7,
        is_active=False,
    )
    DriverZoneReminder.objects.create(
        user=user,
        title="Zrobiony przegląd",
        reminder_type=DriverZoneReminderType.TECHNICAL_INSPECTION,
        due_date=due_date,
        notify_days_before=7,
        completed_at=timezone.now(),
    )

    call_command("notify_driver_zone_reminders")

    assert not UserNotification.objects.filter(user=user).exists()


@pytest.mark.parametrize(
    ("start", "months", "expected"),
    [
        (date(2026, 1, 31), 1, date(2026, 2, 28)),
        (date(2028, 1, 31), 1, date(2028, 2, 29)),
        (date(2026, 11, 15), 3, date(2027, 2, 15)),
        (date(2026, 12, 31), 12, date(2027, 12, 31)),
    ],
)
def test_add_months_keeps_the_day_or_falls_back_to_the_last_day_of_the_month(
    start, months, expected
):
    assert add_months(start, months) == expected
