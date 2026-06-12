from django.utils import timezone

from .types import SupportsNotificationMetadata


def get_payment_checkout_url(session) -> str:
    return f"/platnosci/{session.uuid}"


def get_payment_status_notification_key(status: str) -> str:
    return f"checkoutStatus:{status}"


def has_metadata_notification(metadata: dict | None, key: str) -> bool:
    notifications = (metadata or {}).get("notifications") or {}
    return bool(notifications.get(key))


def mark_metadata_notification_sent(
    obj: SupportsNotificationMetadata,
    key: str,
    *,
    sent_at=None,
) -> None:
    current_time = sent_at or timezone.now()
    metadata = dict(obj.metadata or {})
    notifications = dict(metadata.get("notifications") or {})
    notifications[key] = current_time.isoformat()
    metadata["notifications"] = notifications
    obj.metadata = metadata
    obj.save(update_fields=("metadata", "updated_at"))
