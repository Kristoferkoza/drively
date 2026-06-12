from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost


def published_driver_zone_posts() -> QuerySet[DriverZonePost]:
    now = timezone.now()
    return (
        DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PUBLISHED,
            published_at__lte=now,
        )
        .filter(
            ~Q(kind=DriverZonePostKind.JOB_OFFER)
            | Q(expires_at__isnull=True)
            | Q(expires_at__gt=now)
        )
        .select_related("author")
        .prefetch_related("tags")
    )


def active_legal_alert_posts(
    queryset: QuerySet[DriverZonePost],
) -> QuerySet[DriverZonePost]:
    now = timezone.now()
    return queryset.filter(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        is_legal_alert=True,
    ).filter(
        Q(legal_alert_expires_at__isnull=True) | Q(legal_alert_expires_at__gt=now)
    )
