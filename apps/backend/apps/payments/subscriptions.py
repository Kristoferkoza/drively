from django.db import models, transaction
from django.utils import timezone

from .choices import (
    PaymentAccessMode,
    PaymentEntitlementStatus,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from .events import build_provider_event_id, record_provider_event
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutSession, PaymentSubscription
from .notifications import notify_payment_subscription_expired


def create_subscription_for_session(
    *,
    session: PaymentCheckoutSession,
    expires_at,
) -> PaymentSubscription | None:
    if session.product.access_mode != PaymentAccessMode.SUBSCRIPTION:
        return None
    if not session.price_id or not expires_at:
        return None

    subscription, created = PaymentSubscription.objects.update_or_create(
        checkout_session=session,
        defaults={
            "user": session.user,
            "product": session.product,
            "price": session.price,
            "status": PaymentSubscriptionStatus.ACTIVE,
            "current_period_start": session.completed_at or timezone.now(),
            "current_period_end": expires_at,
            "cancel_at_period_end": False,
            "cancelled_at": None,
            "cancellation_reason": "",
            "metadata": {
                "provider": session.provider,
                "providerReference": session.provider_reference,
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        },
    )
    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.SUBSCRIPTION_CREATED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=PaymentProviderEventType.SUBSCRIPTION_CREATED,
            ),
            checkout_session=session,
            payload={
                "subscriptionUuid": str(subscription.uuid),
                "priceCode": session.price.code if session.price_id else "",
                "currentPeriodEnd": subscription.current_period_end.isoformat(),
            },
        )
    return subscription


def cancel_subscription_at_period_end(
    *,
    user,
    subscription_uuid,
    reason: str = "",
) -> PaymentSubscription:
    try:
        subscription = PaymentSubscription.objects.select_related(
            "product",
            "price",
            "checkout_session",
        ).get(uuid=subscription_uuid, user=user)
    except PaymentSubscription.DoesNotExist as exc:
        raise PaymentCheckoutError("Subskrypcja nie jest dostępna.") from exc

    if subscription.cancel_at_period_end:
        return subscription

    now = timezone.now()
    subscription.cancel_at_period_end = True
    subscription.cancelled_at = now
    subscription.cancellation_reason = reason.strip()[:255]
    metadata = dict(subscription.metadata or {})
    metadata["cancellationPolicy"] = "access_until_period_end_no_refund"
    metadata["accessRetainedUntil"] = subscription.current_period_end.isoformat()
    metadata["refundCreated"] = False
    subscription.metadata = metadata
    subscription.save(
        update_fields=(
            "cancel_at_period_end",
            "cancelled_at",
            "cancellation_reason",
            "metadata",
            "updated_at",
        )
    )
    record_provider_event(
        event_type=PaymentProviderEventType.SUBSCRIPTION_CANCELLED,
        event_id=build_provider_event_id(
            provider_reference=subscription.checkout_session.provider_reference,
            event_type=PaymentProviderEventType.SUBSCRIPTION_CANCELLED,
        ),
        checkout_session=subscription.checkout_session,
        payload={
            "subscriptionUuid": str(subscription.uuid),
            "cancelAtPeriodEnd": True,
            "cancelledAt": now.isoformat(),
            "currentPeriodEnd": subscription.current_period_end.isoformat(),
            "refundCreated": False,
            "reason": subscription.cancellation_reason,
        },
    )
    return subscription


def expire_subscription_period(
    *,
    subscription: PaymentSubscription,
    expired_at=None,
) -> bool:
    current_time = expired_at or timezone.now()
    if subscription.status != PaymentSubscriptionStatus.ACTIVE:
        return False
    if subscription.current_period_end > current_time:
        return False

    with transaction.atomic():
        subscription = (
            PaymentSubscription.objects.select_for_update(of=("self",))
            .select_related("checkout_session", "product", "price")
            .get(pk=subscription.pk)
        )
        if subscription.status != PaymentSubscriptionStatus.ACTIVE:
            return False
        if subscription.current_period_end > current_time:
            return False

        metadata = dict(subscription.metadata or {})
        metadata["expiredAt"] = current_time.isoformat()
        metadata["expirationReason"] = "period_end"
        subscription.status = PaymentSubscriptionStatus.EXPIRED
        subscription.metadata = metadata
        subscription.save(update_fields=("status", "metadata", "updated_at"))

        # Expire active entitlements of this session that have not themselves
        # been extended past this period, plus lifetime ones (expires_at=None,
        # excluded from expires_at__lte=current_time in SQL because NULL
        # comparisons return NULL, so without the explicit isnull branch they
        # would stay ACTIVE after the subscription period ends, keeping
        # access_granted=True indefinitely). QA-CODE-001: expiring every
        # active entitlement of the session regardless of its own expires_at
        # used to cut off access a later, still-running grant of a different
        # product (or a promotion bonus) had already extended past this
        # session's own period.
        entitlements = subscription.checkout_session.entitlements.filter(
            status=PaymentEntitlementStatus.ACTIVE,
        ).filter(models.Q(expires_at__isnull=True) | models.Q(expires_at__lte=current_time))
        for entitlement in entitlements:
            entitlement_metadata = dict(entitlement.metadata or {})
            entitlement_metadata["expiredBy"] = "payment_subscription_period_end"
            entitlement_metadata["expiredAt"] = current_time.isoformat()
            entitlement.status = PaymentEntitlementStatus.EXPIRED
            entitlement.metadata = entitlement_metadata
            entitlement.save(update_fields=("status", "metadata", "updated_at"))

        if not subscription.checkout_session.entitlements.filter(
            status=PaymentEntitlementStatus.ACTIVE,
        ).exists():
            subscription.checkout_session.access_granted = False
            subscription.checkout_session.save(update_fields=("access_granted", "updated_at"))

        record_provider_event(
            event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
            event_id=build_provider_event_id(
                provider_reference=subscription.checkout_session.provider_reference,
                event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
            ),
            checkout_session=subscription.checkout_session,
            payload={
                "subscriptionUuid": str(subscription.uuid),
                "currentPeriodEnd": subscription.current_period_end.isoformat(),
                "expiredAt": current_time.isoformat(),
                "cancelAtPeriodEnd": subscription.cancel_at_period_end,
            },
        )
        notify_payment_subscription_expired(subscription)
        return True


def expire_payment_subscriptions(*, now=None, batch_size: int = 100) -> int:
    current_time = now or timezone.now()
    subscription_ids = list(
        PaymentSubscription.objects.filter(
            status=PaymentSubscriptionStatus.ACTIVE,
            current_period_end__lte=current_time,
        )
        .order_by("current_period_end", "id")
        .values_list("id", flat=True)[: max(1, batch_size)]
    )

    expired_count = 0
    for subscription_id in subscription_ids:
        subscription = PaymentSubscription.objects.get(pk=subscription_id)
        if expire_subscription_period(
            subscription=subscription,
            expired_at=current_time,
        ):
            expired_count += 1
    return expired_count
