from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from .choices import (
    CheckoutSessionStatus,
    PaymentComplaintStatus,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from .events import record_provider_event
from .models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentRefund,
    PaymentSubscription,
)

PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS = 3


def get_payment_checkout_url(session: PaymentCheckoutSession) -> str:
    return f"/platnosci/{session.uuid}"


def get_payment_status_notification_key(status: str) -> str:
    return f"checkoutStatus:{status}"


def has_metadata_notification(metadata: dict | None, key: str) -> bool:
    notifications = (metadata or {}).get("notifications") or {}
    return bool(notifications.get(key))


def mark_metadata_notification_sent(obj, key: str, *, sent_at=None) -> None:
    current_time = sent_at or timezone.now()
    metadata = dict(obj.metadata or {})
    notifications = dict(metadata.get("notifications") or {})
    notifications[key] = current_time.isoformat()
    metadata["notifications"] = notifications
    obj.metadata = metadata
    obj.save(update_fields=("metadata", "updated_at"))


def notify_checkout_terminal_status(session: PaymentCheckoutSession) -> None:
    if session.status not in (
        CheckoutSessionStatus.SUCCEEDED,
        CheckoutSessionStatus.FAILED,
        CheckoutSessionStatus.CANCELLED,
        CheckoutSessionStatus.EXPIRED,
    ):
        return

    notification_key = get_payment_status_notification_key(session.status)
    if has_metadata_notification(session.metadata, notification_key):
        return

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        title = "Płatność została przyjęta"
        message = (
            "Płatność w Drively została potwierdzona, a dostęp lub zamówienie "
            "zostały zaktualizowane."
        )
        status = UserNotificationStatus.SUCCESS
        priority = UserNotificationPriority.MEDIUM
    elif session.status == CheckoutSessionStatus.FAILED:
        title = "Płatność została odrzucona"
        message = session.failure_reason or (
            "Operator odrzucił płatność. Możesz wrócić do produktu i spróbować ponownie."
        )
        status = UserNotificationStatus.ERROR
        priority = UserNotificationPriority.HIGH
    elif session.status == CheckoutSessionStatus.CANCELLED:
        title = "Płatność została anulowana"
        message = session.failure_reason or "Checkout został anulowany przed opłaceniem."
        status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    else:
        title = "Płatność wygasła"
        message = session.failure_reason or (
            "Sesja płatności wygasła przed potwierdzeniem przez operatora."
        )
        status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM

    create_user_notification(
        user=session.user,
        notification_type=UserNotificationType.PAYMENT_STATUS,
        title=title,
        message=message,
        status=status,
        priority=priority,
        action_url=get_payment_checkout_url(session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(session, notification_key)


def notify_payment_refund_succeeded(refund: PaymentRefund) -> None:
    notification_key = f"refund:{refund.uuid}:succeeded"
    if has_metadata_notification(refund.metadata, notification_key):
        return

    create_user_notification(
        user=refund.checkout_session.user,
        notification_type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności został zapisany",
        message=(
            "Support Drively utworzył zwrot powiązany z Twoją płatnością. "
            "Szczegóły znajdziesz przy płatności."
        ),
        status=UserNotificationStatus.SUCCESS,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_checkout_url(refund.checkout_session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(refund, notification_key)


def notify_payment_subscription_expired(subscription: PaymentSubscription) -> None:
    notification_key = f"subscription:{subscription.uuid}:expired"
    if has_metadata_notification(subscription.metadata, notification_key):
        return

    create_user_notification(
        user=subscription.user,
        notification_type=UserNotificationType.PAYMENT_SUBSCRIPTION,
        title="Subskrypcja wygasła",
        message=(
            "Opłacony okres subskrypcji dobiegł końca. Dostęp powiązany z tym "
            "planem został zaktualizowany."
        ),
        status=UserNotificationStatus.WARNING,
        priority=UserNotificationPriority.MEDIUM,
        action_url="/profil/platnosci",
        action_label="Otwórz płatności",
    )
    mark_metadata_notification_sent(subscription, notification_key)


def notify_payment_subscription_ending_soon(
    *,
    subscription: PaymentSubscription,
    now=None,
    window_days: int = PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
) -> bool:
    current_time = now or timezone.now()
    notification_key = f"subscription:{subscription.uuid}:ending_soon"
    if has_metadata_notification(subscription.metadata, notification_key):
        return False

    create_user_notification(
        user=subscription.user,
        notification_type=UserNotificationType.PAYMENT_SUBSCRIPTION,
        title="Subskrypcja kończy się wkrótce",
        message=(
            "Opłacony okres subskrypcji kończy się niedługo. "
            "Sprawdź swoje płatności, jeśli chcesz zachować dostęp."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url="/profil/platnosci",
        action_label="Otwórz płatności",
    )
    mark_metadata_notification_sent(subscription, notification_key, sent_at=current_time)
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.SUBSCRIPTION_ENDING_SOON,
        event_id=(
            f"subscription:{subscription.uuid}:"
            f"{PaymentProviderEventType.SUBSCRIPTION_ENDING_SOON}"
        ),
        checkout_session=subscription.checkout_session,
        payload={
            "subscriptionUuid": str(subscription.uuid),
            "currentPeriodEnd": subscription.current_period_end.isoformat(),
            "windowDays": window_days,
            "notifiedAt": current_time.isoformat(),
        },
    )
    return True


def notify_payment_subscriptions_ending_soon(
    *,
    now=None,
    days: int = PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
    batch_size: int = 100,
) -> int:
    current_time = now or timezone.now()
    window_days = max(1, int(days))
    window_end = current_time + timedelta(days=window_days)
    subscription_ids = list(
        PaymentSubscription.objects.filter(
            status=PaymentSubscriptionStatus.ACTIVE,
            current_period_end__gt=current_time,
            current_period_end__lte=window_end,
        )
        .order_by("current_period_end", "id")
        .values_list("id", flat=True)[: max(1, batch_size)]
    )

    notified_count = 0
    for subscription_id in subscription_ids:
        subscription = PaymentSubscription.objects.select_related(
            "checkout_session",
            "user",
        ).get(pk=subscription_id)
        if notify_payment_subscription_ending_soon(
            subscription=subscription,
            now=current_time,
            window_days=window_days,
        ):
            notified_count += 1
    return notified_count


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
            "Support Drively otrzymał Twoje zgłoszenie płatnicze. "
            "Decyzja i ewentualny zwrot pojawią się przy tej płatności."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )

    staff_users = get_user_model().objects.filter(is_active=True, is_staff=True).exclude(
        id=complaint.user_id,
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

    if complaint.status == PaymentComplaintStatus.IN_REVIEW:
        title = "Support weryfikuje zgłoszenie płatności"
        message = "Twoje zgłoszenie płatnicze jest sprawdzane przez support Drively."
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.RESOLVED:
        title = "Zgłoszenie płatności zostało rozwiązane"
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
        notification_status = UserNotificationStatus.SUCCESS
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.REJECTED:
        title = "Zgłoszenie płatności zostało odrzucone"
        message = "Support zapisał decyzję odmowną przy Twoim zgłoszeniu płatniczym."
        notification_status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.CANCELLED:
        title = "Zgłoszenie płatności zostało anulowane"
        message = (
            "Support anulował zgłoszenie płatnicze. "
            "Szczegóły znajdziesz przy płatności."
        )
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.LOW
    else:
        return

    create_user_notification(
        user=complaint.user,
        notification_type=UserNotificationType.PAYMENT_COMPLAINT,
        title=title,
        message=message,
        status=notification_status,
        priority=priority,
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )
