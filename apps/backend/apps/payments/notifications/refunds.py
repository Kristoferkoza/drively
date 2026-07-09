from apps.payments.models import PaymentRefund
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from .base import (
    get_payment_checkout_url,
    has_metadata_notification,
    mark_metadata_notification_sent,
)


def notify_payment_refund_succeeded(refund: PaymentRefund) -> None:
    notification_key = f"refund:{refund.uuid}:succeeded"
    if has_metadata_notification(refund.metadata, notification_key):
        return

    create_user_notification(
        user=refund.checkout_session.user,
        notification_type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności został zapisany",
        message=(
            "Support Drivingo utworzył zwrot powiązany z Twoją płatnością. "
            "Szczegóły znajdziesz przy płatności."
        ),
        status=UserNotificationStatus.SUCCESS,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_checkout_url(refund.checkout_session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(refund, notification_key)
