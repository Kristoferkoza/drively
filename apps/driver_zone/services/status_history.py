from apps.driver_zone.models import DriverZonePost, DriverZonePostStatusHistory


def create_post_status_history_entry(
    *,
    post: DriverZonePost,
    new_status: str,
    old_status: str = "",
    actor=None,
    note: str = "",
    rejection_reason: str = "",
) -> DriverZonePostStatusHistory:
    return DriverZonePostStatusHistory.objects.create(
        post=post,
        old_status=old_status,
        new_status=new_status,
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        note=note,
        rejection_reason=rejection_reason,
    )
