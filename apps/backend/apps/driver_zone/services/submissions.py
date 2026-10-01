from django.db import transaction
from django.utils import timezone

from apps.common.exceptions import StaleWrite
from apps.driver_zone.choices import (
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
)
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.submissions import lock_pending_driver_zone_submission
from apps.driver_zone.services.notifications import notify_driver_zone_submission_decision
from apps.driver_zone.services.status_history import create_post_status_history_entry


def lock_pending_submission_or_refuse(post: DriverZonePost) -> DriverZonePost:
    """The view read the entry outside the transaction; a second moderator may have settled it since."""
    locked = lock_pending_driver_zone_submission(post.uuid)
    if locked is None:
        raise StaleWrite(
            "Ten wpis nie czeka już w kolejce moderacji. Odśwież kolejkę.",
            code="submission_not_pending",
        )
    return locked


@transaction.atomic
def moderate_driver_zone_submission(
    *,
    moderator,
    post: DriverZonePost,
    action: str,
    rejection_reason: str = "",
    note: str = "",
) -> DriverZonePost:
    post = lock_pending_submission_or_refuse(post)
    now = timezone.now()
    old_status = post.status
    if action == DriverZoneSubmissionModerationAction.PUBLISH:
        post.publish(reviewer=moderator)
        post.moderation_note = note
        post.rejection_reason = ""
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "published_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.PUBLISHED,
            actor=moderator,
            note=note,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    if action == DriverZoneSubmissionModerationAction.REQUEST_CHANGES:
        post.status = DriverZonePostStatus.CHANGES_REQUESTED
        post.reviewed_by = moderator
        post.reviewed_at = now
        post.moderation_note = note
        post.rejection_reason = ""
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.CHANGES_REQUESTED,
            actor=moderator,
            note=note,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    if action == DriverZoneSubmissionModerationAction.REJECT:
        post.status = DriverZonePostStatus.REJECTED
        post.reviewed_by = moderator
        post.reviewed_at = now
        post.moderation_note = note
        post.rejection_reason = rejection_reason
        post.updated_at = now
        post.save(
            update_fields=(
                "status",
                "reviewed_by",
                "reviewed_at",
                "moderation_note",
                "rejection_reason",
                "updated_at",
            )
        )
        create_post_status_history_entry(
            post=post,
            old_status=old_status,
            new_status=DriverZonePostStatus.REJECTED,
            actor=moderator,
            note=note,
            rejection_reason=rejection_reason,
        )
        notify_driver_zone_submission_decision(post=post)
        return post

    raise ValueError("Unsupported driver zone submission moderation action.")
