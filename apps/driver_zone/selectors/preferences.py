from apps.driver_zone.models import DriverZoneUserPreference


def get_or_create_driver_zone_preferences(*, user) -> DriverZoneUserPreference:
    preferences, _created = DriverZoneUserPreference.objects.get_or_create(user=user)
    return preferences
