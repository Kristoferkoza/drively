from django.db.models import QuerySet

from apps.driver_zone.models import DriverZoneLegalUpdateSubscription


def user_driver_zone_legal_update_subscriptions(
    *,
    user,
) -> QuerySet[DriverZoneLegalUpdateSubscription]:
    return DriverZoneLegalUpdateSubscription.objects.filter(user=user).order_by(
        "-is_active",
        "-updated_at",
        "-id",
    )


def active_driver_zone_legal_update_subscriptions(
) -> QuerySet[DriverZoneLegalUpdateSubscription]:
    return (
        DriverZoneLegalUpdateSubscription.objects.filter(is_active=True)
        .select_related("user")
        .order_by("user_id", "id")
    )
