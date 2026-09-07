from django.contrib.auth import get_user_model

from apps.common.brand import BRAND_NAME
from apps.payments.choices import PaymentComplaintStatus
from apps.payments.models import PaymentComplaint
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from .base import get_payment_checkout_url


def get_payment_complaint_checkout_url(complaint: PaymentComplaint) -> str:
    return get_payment_checkout_url(complaint.checkout_session)


def get_payment_complaint_admin_url(status: str = PaymentComplaintStatus.NEW) -> str:
    return f"/platnosci/reklamacje?status={status}"


def notify_payment_complaint_created(complaint: PaymentComplaint) -> None:
    create_user_notification(
        user=complaint.user,
        notification_type=UserNotificationType.PAYMENT_COMPLAINT,
        title="Przyjęliśmy zgłoszenie płatności",
        message=(
            f"Support {BRAND_NAME} otrzymał Twoje zgłoszenie płatnicze. "
            "Decyzja i ewentualny zwrot pojawią się przy tej płatności."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )

    staff_users = (
        get_user_model()
        .objects.filter(is_active=True, is_staff=True)
        .exclude(
            id=complaint.user_id,
        )
    )
    for staff_user in staff_users:
        create_user_notification(
            user=staff_user,
            notification_type=UserNotificationType.PAYMENT_COMPLAINT,
            title="Nowe zgłoszenie płatnicze",
            message=(
                f"{complaint.user.email} utworzył zgłoszenie: {complaint.subject}. "
                "Sprawdź kolejkę reklamacji płatności."
            ),
            status=UserNotificationStatus.WARNING,
            priority=UserNotificationPriority.HIGH,
            action_url=get_payment_complaint_admin_url(PaymentComplaintStatus.NEW),
            action_label="Otwórz kolejkę",
        )


def notify_payment_complaint_status_updated(
    *,
    complaint: PaymentComplaint,
    actor,
) -> None:
    if complaint.status == PaymentComplaintStatus.CANCELLED and actor.id == complaint.user_id:
        return

    payload = get_payment_complaint_status_notification_payload(complaint)
    if payload is None:
        return

    create_user_notification(
        user=complaint.user,
        notification_type=UserNotificationType.PAYMENT_COMPLAINT,
        title=payload["title"],
        message=payload["message"],
        status=payload["status"],
        priority=payload["priority"],
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )


def get_payment_complaint_status_notification_payload(
    complaint: PaymentComplaint,
) -> dict | None:
    if complaint.status == PaymentComplaintStatus.IN_REVIEW:
        return {
            "title": "Support weryfikuje zgłoszenie płatności",
            "message": f"Twoje zgłoszenie płatnicze jest sprawdzane przez support {BRAND_NAME}.",
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.MEDIUM,
        }
    if complaint.status == PaymentComplaintStatus.RESOLVED:
        if complaint.refund_id is not None:
            message = (
                "Support zaakceptował reklamację i utworzył powiązany zwrot demo. "
                "Szczegóły znajdziesz przy płatności."
            )
        else:
            message = (
                "Support zakończył obsługę zgłoszenia płatniczego. "
                "Szczegóły decyzji znajdziesz przy płatności."
            )
        return {
            "title": "Zgłoszenie płatności zostało rozwiązane",
            "message": message,
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
        }
    if complaint.status == PaymentComplaintStatus.REJECTED:
        return {
            "title": "Zgłoszenie płatności zostało odrzucone",
            "message": "Support zapisał decyzję odmowną przy Twoim zgłoszeniu płatniczym.",
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.MEDIUM,
        }
    if complaint.status == PaymentComplaintStatus.CANCELLED:
        return {
            "title": "Zgłoszenie płatności zostało anulowane",
            "message": (
                "Support anulował zgłoszenie płatnicze. Szczegóły znajdziesz przy płatności."
            ),
            "status": UserNotificationStatus.INFO,
            "priority": UserNotificationPriority.LOW,
        }
    return None
