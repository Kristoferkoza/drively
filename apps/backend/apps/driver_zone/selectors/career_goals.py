from apps.driver_zone.models import DriverZoneCareerGoal


def get_active_driver_zone_career_goals():
    return DriverZoneCareerGoal.objects.filter(is_active=True).order_by(
        "order",
        "title",
    )
