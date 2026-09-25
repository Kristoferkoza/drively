from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneSavedEducationalMaterial,
)
from apps.driver_zone.selectors.posts.types import DriverZonePostPage


def _material_page(model, order_by, *, user, offset: int, limit: int) -> DriverZonePostPage:
    queryset = (
        model.objects.filter(
            user=user,
            post__status=DriverZonePostStatus.PUBLISHED,
            post__kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            post__published_at__lte=timezone.now(),
        )
        .select_related("post", "post__author")
        .prefetch_related("post__tags")
        .order_by(order_by)
    )
    total_count = queryset.count()
    rows = list(queryset[offset : offset + limit])

    return DriverZonePostPage(
        items=[row.post for row in rows],
        total_count=total_count,
    )


def get_saved_educational_material_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    return _material_page(
        DriverZoneSavedEducationalMaterial, "-created_at", user=user, offset=offset, limit=limit
    )


def get_completed_educational_material_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    return _material_page(
        DriverZoneCompletedEducationalMaterial,
        "-completed_at",
        user=user,
        offset=offset,
        limit=limit,
    )
