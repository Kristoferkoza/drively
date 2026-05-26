from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass

from django.db import transaction
from django.utils import timezone

from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationDeliveryStatus,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)


@dataclass(frozen=True)
class NotificationDeliveryPlan:
    """Describes how a logical notification should be delivered."""

    channels: tuple[str, ...] = (UserNotificationDeliveryChannel.PLATFORM,)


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

    The current product consumes the platform channel immediately. E-mail, SMS and
    push providers can later process the pending delivery rows without changing
    the dashboard inbox API contract.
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
                delivered_at=(
                    now if channel == UserNotificationDeliveryChannel.PLATFORM else None
                ),
            )
            for channel in channels
        )

    return notification
