from django.db.models import QuerySet

from apps.driver_zone.models import DriverZoneReminder


def user_driver_zone_reminders(*, user) -> QuerySet[DriverZoneReminder]:
    return DriverZoneReminder.objects.filter(user=user)


def active_driver_zone_reminders() -> QuerySet[DriverZoneReminder]:
    return DriverZoneReminder.objects.filter(
        is_active=True,
        completed_at__isnull=True,
    ).select_related("user")
