from apps.common.brand import BRAND_NAME
from apps.payments.choices import CheckoutSessionStatus
from apps.payments.models import PaymentCheckoutSession
from apps.payments.statuses import is_terminal_checkout_status
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from .base import (
    get_payment_checkout_url,
    get_payment_status_notification_key,
    has_metadata_notification,
    mark_metadata_notification_sent,
)


def get_checkout_status_notification_payload(session: PaymentCheckoutSession) -> dict:
    if session.status == CheckoutSessionStatus.SUCCEEDED:
        return {
            "title": "Płatność została przyjęta",
            "message": (
                f"Płatność w {BRAND_NAME} została potwierdzona. Zakup jest już "
                "widoczny na Twoim koncie."
            ),
            "status": UserNotificationStatus.SUCCESS,
            "priority": UserNotificationPriority.MEDIUM,
        }
    if session.status == CheckoutSessionStatus.FAILED:
        return {
            "title": "Płatność została odrzucona",
            "message": session.failure_reason
            or (
                "Operator płatności odrzucił tę płatność. Możesz wrócić do produktu i spróbować ponownie."
            ),
            "status": UserNotificationStatus.ERROR,
            "priority": UserNotificationPriority.HIGH,
        }
    if session.status == CheckoutSessionStatus.CANCELLED:
        return {
            "title": "Płatność została anulowana",
            "message": session.failure_reason or "Płatność została anulowana, zanim ją opłacono.",
            "status": UserNotificationStatus.WARNING,
            "priority": UserNotificationPriority.MEDIUM,
        }
    return {
        "title": "Płatność wygasła",
        "message": session.failure_reason
        or "Czas na zapłatę minął, zanim płatność została potwierdzona.",
        "status": UserNotificationStatus.WARNING,
        "priority": UserNotificationPriority.MEDIUM,
    }


def notify_checkout_terminal_status(session: PaymentCheckoutSession) -> None:
    if not is_terminal_checkout_status(session.status):
        return

    notification_key = get_payment_status_notification_key(session.status)
    if has_metadata_notification(session.metadata, notification_key):
        return

    payload = get_checkout_status_notification_payload(session)
    create_user_notification(
        user=session.user,
        notification_type=UserNotificationType.PAYMENT_STATUS,
        title=payload["title"],
        message=payload["message"],
        status=payload["status"],
        priority=payload["priority"],
        action_url=get_payment_checkout_url(session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(session, notification_key)
