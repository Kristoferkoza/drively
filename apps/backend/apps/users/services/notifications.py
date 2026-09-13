from __future__ import annotations

from collections.abc import Iterable

from django.db import transaction
from django.utils import timezone

from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
    UserNotificationPreferences,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)


def normalize_delivery_channels(channels: Iterable[str] | None) -> tuple[str, ...]:
    """Return unique, valid delivery channels while keeping caller order."""

    allowed = {choice[0] for choice in UserNotificationDeliveryChannel.choices}
    values = tuple(channels or (UserNotificationDeliveryChannel.PLATFORM,))
    normalized: list[str] = []

    for channel in values:
        if channel not in allowed or channel in normalized:
            continue
        normalized.append(channel)

    return tuple(normalized or (UserNotificationDeliveryChannel.PLATFORM,))


def create_user_notification(
    *,
    user,
    title: str,
    message: str,
    notification_type: str = UserNotificationType.SYSTEM,
    status: str = UserNotificationStatus.INFO,
    priority: str = UserNotificationPriority.MEDIUM,
    school_name: str = "",
    action_url: str = "",
    action_label: str = "",
    delivery_channels: Iterable[str] | None = None,
) -> UserNotification:
    """Create a logical notification and delivery rows for selected channels.

    The platform channel is consumed at once, and the other providers can process their pending rows later without changing the inbox contract.
    """

    channels = normalize_delivery_channels(delivery_channels)

    now = timezone.now()

    with transaction.atomic():
        notification = UserNotification.objects.create(
            user=user,
            type=notification_type,
            title=title,
            message=message,
            status=status,
            priority=priority,
            school_name=school_name,
            action_url=action_url,
            action_label=action_label,
        )
        UserNotificationDelivery.objects.bulk_create(
            UserNotificationDelivery(
                notification=notification,
                channel=channel,
                status=(
                    UserNotificationDeliveryStatus.DELIVERED
                    if channel == UserNotificationDeliveryChannel.PLATFORM
                    else UserNotificationDeliveryStatus.PENDING
                ),
                delivered_at=(now if channel == UserNotificationDeliveryChannel.PLATFORM else None),
            )
            for channel in channels
        )

    return notification


def mark_notification_read(notification) -> None:
    """Record that the owner opened this notice, once."""

    if notification.read_at is not None:
        return

    notification.read_at = timezone.now()
    notification.save(update_fields=["read_at", "updated_at"])


def mark_all_notifications_read(user) -> int:
    """Empty the unread badge in one statement, returning how many it cleared."""

    now = timezone.now()
    return UserNotification.objects.filter(user=user, read_at__isnull=True).update(
        read_at=now, updated_at=now
    )


def get_or_create_notification_preferences(user):
    """The consent rows this person's settings screen edits, written on first visit.

    Created rather than defaulted, because one toggle would otherwise PATCH the whole set and overwrite consent nobody gave.
    """

    preferences, _ = UserNotificationPreferences.objects.get_or_create(user=user)
    return preferences
