from datetime import timedelta

from django.utils import timezone

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from apps.payments.choices import (
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from apps.payments.events import record_provider_event
from apps.payments.models import PaymentSubscription

from .base import has_metadata_notification, mark_metadata_notification_sent

PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS = 3
PAYMENT_PROFILE_URL = "/profil/platnosci"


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
        action_url=PAYMENT_PROFILE_URL,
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
        action_url=PAYMENT_PROFILE_URL,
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
