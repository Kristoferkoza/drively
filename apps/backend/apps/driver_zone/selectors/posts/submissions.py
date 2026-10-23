from django.db.models import QuerySet

from apps.driver_zone.choices import DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.types import DriverZoneModerationQueuePage


def driver_zone_moderation_queue() -> QuerySet[DriverZonePost]:
    return DriverZonePost.objects.filter(status=DriverZonePostStatus.PENDING, report_count=0)


def pending_driver_zone_submissions_for_moderation() -> QuerySet[DriverZonePost]:
    return (
        driver_zone_moderation_queue()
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
    return pending_driver_zone_submissions_for_moderation().filter(uuid=post_uuid).first()


def lock_pending_driver_zone_submission(post_uuid) -> DriverZonePost | None:
    # `of` keeps the lock on the post alone: the joined author and reviewer are nullable.
    return (
        pending_driver_zone_submissions_for_moderation()
        .select_for_update(of=("self",))
        .filter(uuid=post_uuid)
        .first()
    )
