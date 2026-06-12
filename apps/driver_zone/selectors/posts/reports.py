from django.db.models import QuerySet

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.types import DriverZoneModerationQueuePage


def reported_driver_zone_posts_for_moderation() -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(
            report_count__gt=0,
            content_reports__status=DriverZoneContentReportStatus.OPEN,
        )
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .select_related("author", "reviewed_by")
        .prefetch_related("tags", "content_reports", "content_reports__user")
        .distinct()
        .order_by("-report_count", "-updated_at")
    )


def get_reported_driver_zone_post_page_for_moderation(
    *,
    offset: int,
    limit: int,
) -> DriverZoneModerationQueuePage:
    queryset = reported_driver_zone_posts_for_moderation()
    total_count = queryset.count()

    return DriverZoneModerationQueuePage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def get_reported_driver_zone_post_for_moderation_by_uuid(
    post_uuid,
) -> DriverZonePost | None:
    return reported_driver_zone_posts_for_moderation().filter(uuid=post_uuid).first()
