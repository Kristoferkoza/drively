from django.db.models import QuerySet

from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.types import (
    DriverZoneModerationQueuePage,
    DriverZonePostPage,
)


def user_driver_zone_submissions(*, user) -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(author=user)
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .select_related("author", "reviewed_by")
        .prefetch_related("tags", "status_history__actor")
        .order_by("-created_at")
    )


def get_user_driver_zone_submission_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = user_driver_zone_submissions(user=user)
    total_count = queryset.count()

    return DriverZonePostPage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def pending_driver_zone_submissions_for_moderation() -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PENDING,
            report_count=0,
        )
        .select_related("author", "reviewed_by")
        .prefetch_related("tags", "status_history__actor")
        .order_by("created_at")
    )


def get_pending_driver_zone_submission_page_for_moderation(
    *,
    offset: int,
    limit: int,
) -> DriverZoneModerationQueuePage:
    queryset = pending_driver_zone_submissions_for_moderation()
    total_count = queryset.count()

    return DriverZoneModerationQueuePage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def get_pending_driver_zone_submission_for_moderation_by_uuid(
    post_uuid,
) -> DriverZonePost | None:
    return (
        pending_driver_zone_submissions_for_moderation()
        .filter(uuid=post_uuid)
        .first()
    )
