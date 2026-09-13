"""Notifications for the staff join-request decision.

One notification to the requester the moment the school decides, because the decision used to reach nobody at all.
"""

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

WORK_SCHOOL_PICKER_URL = "/szkoly"


def notify_user_about_join_request_decision(join_request, *, school, approved: bool):
    title = (
        "Prośba o dołączenie została zaakceptowana"
        if approved
        else "Prośba o dołączenie została odrzucona"
    )
    message = (
        f"Szkoła {school.name} zaakceptowała Twoją prośbę o dołączenie. "
        "Możesz teraz przejść do pracy."
        if approved
        else f"Szkoła {school.name} odrzuciła Twoją prośbę o dołączenie."
    )

    return create_user_notification(
        user=join_request.user,
        notification_type=UserNotificationType.SCHOOL_JOIN_REQUEST_DECIDED,
        title=title,
        message=message,
        status=(UserNotificationStatus.SUCCESS if approved else UserNotificationStatus.WARNING),
        priority=UserNotificationPriority.MEDIUM,
        school_name=school.name,
        action_url=WORK_SCHOOL_PICKER_URL,
        action_label="Zobacz szkoły",
    )
