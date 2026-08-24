"""Notifications for the staff join-request decision (QA-WEB-042).

Approving or rejecting a join request used to leave the requester with no
signal at all: the screen that submitted the request quietly returned to its
pre-submission state, and the school's decision reached nobody. This mirrors
``instructor_notifications.py``: one notification, sent to the requester, the
moment the school decides.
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
