from apps.common.brand import BRAND_NAME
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
        title="Zwrot płatności został zrealizowany",
        message=(
            "Operator płatności potwierdził zwrot środków powiązany z Twoją "
            "płatnością. Szczegóły znajdziesz przy płatności."
        ),
        status=UserNotificationStatus.SUCCESS,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_checkout_url(refund.checkout_session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(refund, notification_key)


def notify_payment_refund_failed(refund: PaymentRefund) -> None:
    """QA-OPS-005: without this, a rejected refund only ever shows up to the
    payer as money that never came back, never as an explained outcome."""

    notification_key = f"refund:{refund.uuid}:failed"
    if has_metadata_notification(refund.metadata, notification_key):
        return

    create_user_notification(
        user=refund.checkout_session.user,
        notification_type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności się nie powiódł",
        message=(
            "Operator płatności nie potwierdził zwrotu środków powiązanego z "
            f"Twoją płatnością. Skontaktuj się z obsługą {BRAND_NAME}, aby wyjaśnić "
            "sprawę."
        ),
        status=UserNotificationStatus.ERROR,
        priority=UserNotificationPriority.HIGH,
        action_url=get_payment_checkout_url(refund.checkout_session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(refund, notification_key)
