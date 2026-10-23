from __future__ import annotations

import calendar
from datetime import date

from django.utils import timezone

from apps.driver_zone.models import DriverZoneReminder
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

DRIVER_ZONE_REMINDER_ACTION_URL = "/strefa-kierowcy/po-zdaniu/przypomnienia"


def add_months(value: date, months: int) -> date:
    month_index = value.month - 1 + months
    year, month = value.year + month_index // 12, month_index % 12 + 1
    return date(year, month, min(value.day, calendar.monthrange(year, month)[1]))


def create_driver_zone_reminder(*, user, completed: bool, data: dict) -> DriverZoneReminder:
    if completed:
        data = {**data, "completed_at": timezone.now(), "is_active": False}
    return DriverZoneReminder.objects.create(user=user, **data)


def update_driver_zone_reminder(
    *,
    reminder: DriverZoneReminder,
    completed: bool | None,
    data: dict,
) -> DriverZoneReminder:
    due_date = data.get("due_date")
    if due_date and due_date != reminder.due_date:
        reminder.last_notified_at = None

    for field, value in data.items():
        setattr(reminder, field, value)

    if completed is True and reminder.repeat_interval_months:
        # Completing a repeating reminder moves it to its next term instead of closing it.
        reminder.due_date = add_months(reminder.due_date, reminder.repeat_interval_months)
        reminder.last_notified_at = None
        reminder.completed_at = None
        reminder.is_active = True
    elif completed is True:
        reminder.completed_at = timezone.now()
        reminder.is_active = False
    elif completed is False:
        reminder.completed_at = None
        reminder.is_active = True

    reminder.save()
    return reminder


def get_reminder_days_left(*, reminder: DriverZoneReminder, today: date) -> int:
    return (reminder.due_date - today).days


def get_reminder_due_label(days_left: int) -> str:
    if days_left == 0:
        return "dzisiaj"
    if days_left == 1:
        return "jutro"
    return f"za {days_left} dni"


def should_notify_driver_zone_reminder(
    *,
    reminder: DriverZoneReminder,
    today: date,
) -> bool:
    if not reminder.is_active or reminder.completed_at:
        return False
    if reminder.last_notified_at:
        return False

    days_left = get_reminder_days_left(reminder=reminder, today=today)
    return 0 <= days_left <= reminder.notify_days_before


def notify_driver_zone_reminder(
    *,
    reminder: DriverZoneReminder,
    today: date,
    now,
) -> bool:
    if not should_notify_driver_zone_reminder(reminder=reminder, today=today):
        return False

    days_left = get_reminder_days_left(reminder=reminder, today=today)
    due_label = get_reminder_due_label(days_left)
    due_date_label = reminder.due_date.strftime("%d.%m.%Y")
    priority = UserNotificationPriority.HIGH if days_left <= 1 else UserNotificationPriority.MEDIUM
    status = UserNotificationStatus.WARNING if days_left <= 1 else UserNotificationStatus.INFO

    create_user_notification(
        user=reminder.user,
        title=f"Przypomnienie: {reminder.title}",
        message=(f"Termin „{reminder.title}” wypada {due_label} ({due_date_label})."),
        notification_type=UserNotificationType.DEADLINE_REMINDER,
        status=status,
        priority=priority,
        action_url=DRIVER_ZONE_REMINDER_ACTION_URL,
        action_label="Zobacz przypomnienia",
    )
    reminder.last_notified_at = now
    reminder.save(update_fields=("last_notified_at", "updated_at"))
    return True


def notify_driver_zone_reminders() -> int:
    now = timezone.now()
    today = timezone.localdate(now)
    sent_count = 0

    from apps.driver_zone.selectors.reminders import active_driver_zone_reminders

    for reminder in active_driver_zone_reminders().iterator():
        if notify_driver_zone_reminder(reminder=reminder, today=today, now=now):
            sent_count += 1

    return sent_count
