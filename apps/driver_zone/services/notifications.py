from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

DRIVER_ZONE_SUBMISSIONS_URL = "/strefa-kierowcy/moje-zgloszenia"


def get_driver_zone_post_kind_label(kind: str) -> str:
    return dict(DriverZonePostKind.choices).get(kind, "zgłoszenie")


def get_submission_decision_notification_payload(post) -> dict | None:
    kind_label = get_driver_zone_post_kind_label(post.kind).lower()

    if post.status == DriverZonePostStatus.PUBLISHED:
        return {
            "title": "Zgłoszenie zostało opublikowane",
            "message": (
                f"Twoje zgłoszenie „{post.title}” jest już widoczne "
                f"w Strefie kierowcy jako {kind_label}."
            ),
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
        }

    if post.status == DriverZonePostStatus.CHANGES_REQUESTED:
        note = post.moderation_note or "Moderator poprosił o doprecyzowanie zgłoszenia."
        return {
            "title": "Zgłoszenie wymaga poprawek",
            "message": f"Twoje zgłoszenie „{post.title}” wymaga zmian: {note}",
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.HIGH,
        }

    if post.status == DriverZonePostStatus.REJECTED:
        reason_label = (
            post.get_rejection_reason_display()
            if post.rejection_reason
            else "nie spełnia zasad publikacji"
        )
        note = (
            f" Moderator dodał notatkę: {post.moderation_note}"
            if post.moderation_note
            else ""
        )
        return {
            "title": "Zgłoszenie zostało odrzucone",
            "message": (
                f"Twoje zgłoszenie „{post.title}” zostało odrzucone. "
                f"Powód: {reason_label}.{note}"
            ),
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.HIGH,
        }

    return None


def notify_driver_zone_submission_decision(*, post) -> None:
    if not post.author_id:
        return

    payload = get_submission_decision_notification_payload(post)
    if not payload:
        return

    create_user_notification(
        user=post.author,
        notification_type=UserNotificationType.DRIVER_ZONE_SUBMISSION,
        action_url=DRIVER_ZONE_SUBMISSIONS_URL,
        action_label="Zobacz moje zgłoszenia",
        **payload,
    )


def notify_driver_zone_job_offer_expiring(*, post) -> None:
    if not post.author_id:
        return

    expires_at = timezone.localtime(post.expires_at) if post.expires_at else None
    expires_label = expires_at.strftime("%d.%m.%Y") if expires_at else "wkrótce"

    create_user_notification(
        user=post.author,
        title="Oferta pracy wkrótce wygaśnie",
        message=(
            f"Oferta „{post.title}” wygaśnie {expires_label}. "
            "Możesz odnowić ją z poziomu listy swoich zgłoszeń."
        ),
        notification_type=UserNotificationType.DEADLINE_REMINDER,
        status=UserNotificationStatus.WARNING,
        priority=UserNotificationPriority.MEDIUM,
        action_url=DRIVER_ZONE_SUBMISSIONS_URL,
        action_label="Odnów ofertę",
    )
