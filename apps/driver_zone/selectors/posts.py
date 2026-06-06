from dataclasses import dataclass
from typing import Iterable
from uuid import UUID

from django.db.models import QuerySet
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost


@dataclass(frozen=True)
class DriverZonePostPage:
    items: Iterable[DriverZonePost]
    total_count: int


def published_driver_zone_posts() -> QuerySet[DriverZonePost]:
    return DriverZonePost.objects.filter(
        status=DriverZonePostStatus.PUBLISHED,
        published_at__lte=timezone.now(),
    ).select_related("author")


def get_driver_zone_post_page(*, kind: str | None, offset: int, limit: int) -> DriverZonePostPage:
    queryset = published_driver_zone_posts()

    if kind in DriverZonePostKind.values:
        queryset = queryset.filter(kind=kind)

    total_count = queryset.count()
    return DriverZonePostPage(
        items=queryset[offset : offset + limit],
        total_count=total_count,
    )


def get_published_driver_zone_post_by_uuid(post_uuid: UUID) -> DriverZonePost | None:
    return published_driver_zone_posts().filter(uuid=post_uuid).first()
