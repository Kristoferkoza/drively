"""Notifications for a staff join request: to the school when it arrives, to the requester when it is decided."""

from apps.common.db_scope import set_current_school
from apps.common.panel_urls import school_staff_requests_url
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..capabilities import has_capability
from ..models import SchoolStaffMembership, SchoolStaffMembershipStatus
from ..presenters.users import get_user_display_name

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


def notify_school_about_join_request(join_request):
    """Tell everyone who can decide on the request that it is waiting."""
    school = join_request.school
    # The requester proved only the school's join code; naming the school lets
    # the floor show who decides, and it is cleared before anything else runs.
    set_current_school(school.id)
    try:
        deciders = [
            membership.user
            for membership in SchoolStaffMembership.objects.filter(
                school=school, status=SchoolStaffMembershipStatus.ACTIVE
            ).select_related("user")
            if has_capability(membership, "staff:manage")
        ]
    finally:
        set_current_school(None)

    requester = get_user_display_name(join_request.user)
    for user in deciders:
        create_user_notification(
            user=user,
            notification_type=UserNotificationType.SCHOOL_JOIN_REQUEST_RECEIVED,
            title="Nowa prośba o dołączenie do kadry",
            message=f"{requester} prosi o dołączenie do kadry szkoły {school.name}.",
            status=UserNotificationStatus.INFO,
            priority=UserNotificationPriority.MEDIUM,
            school_name=school.name,
            action_url=school_staff_requests_url(school),
            action_label="Rozpatrz prośbę",
        )
