from django.db.models import QuerySet

from apps.driver_zone.models import DriverZoneJobAlert


def user_driver_zone_job_alerts(*, user) -> QuerySet[DriverZoneJobAlert]:
    return DriverZoneJobAlert.objects.filter(user=user)


def active_driver_zone_job_alerts() -> QuerySet[DriverZoneJobAlert]:
    return DriverZoneJobAlert.objects.filter(is_active=True).select_related("user")
