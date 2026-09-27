from datetime import timedelta

import pytest
from django.utils import timezone

from apps.payments.checkout_lifecycle import (
    expire_stale_checkout_sessions,
    process_demo_checkout_webhook_event,
)
from apps.payments.choices import (
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProviderEvent,
    PaymentSubscription,
)
from apps.payments.notifications import notify_payment_subscriptions_ending_soon
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from apps.payments.subscriptions import expire_payment_subscriptions
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.payments.helpers import SUBSCRIPTION_CHECKOUT_CONSENTS

pytestmark = pytest.mark.django_db


def checkout_payload(price_code: str = "theory-monthly", **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


def create_checkout(user, **overrides):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        checkout_payload(**overrides),
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def test_terminal_checkout_creation_notifies_user_about_success_and_failure(user):
    succeeded_checkout = create_checkout(user)
    failed_checkout = create_checkout(
        user,
        price_code="theory-14-days",
        paymentScenario="failure",
    )

    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_STATUS,
        title="Płatność została przyjęta",
        action_url=f"/platnosci/{succeeded_checkout.uuid}",
    ).exists()
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_STATUS,
        title="Płatność została odrzucona",
        action_url=f"/platnosci/{failed_checkout.uuid}",
    ).exists()


def test_demo_webhook_success_notifies_user_once(user):
    checkout = create_checkout(user, paymentScenario="pending")

    assert not UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_STATUS,
        action_url=f"/platnosci/{checkout.uuid}",
    ).exists()

    process_demo_checkout_webhook_event(
        event_id="evt-payment-status-success",
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        provider_reference=checkout.provider_reference,
    )
    process_demo_checkout_webhook_event(
        event_id="evt-payment-status-success",
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        provider_reference=checkout.provider_reference,
    )

    assert (
        UserNotification.objects.filter(
            user=user,
            type=UserNotificationType.PAYMENT_STATUS,
            title="Płatność została przyjęta",
            action_url=f"/platnosci/{checkout.uuid}",
        ).count()
        == 1
    )


def test_expired_checkout_notifies_user(user):
    checkout = create_checkout(user, paymentScenario="pending")
    PaymentCheckoutSession.objects.filter(pk=checkout.pk).update(
        expires_at=timezone.now() - timedelta(minutes=1),
    )

    expired_count = expire_stale_checkout_sessions(batch_size=20)

    assert expired_count == 1
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_STATUS,
        title="Płatność wygasła",
        action_url=f"/platnosci/{checkout.uuid}",
    ).exists()


def test_demo_refund_notifies_user_once_confirmed(user):
    """QA-OPS-005: the notification follows confirmation, not the request the
    operator merely accepted, so create_refund_for_session alone sends nothing."""
    checkout = create_checkout(user)

    refund = create_refund_for_session(
        session=checkout,
        refund_type=PaymentRefundType.WITHDRAWAL,
        amount=checkout.amount,
        reason="Zwrot testowy po reklamacji.",
    )

    assert not UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_REFUND,
    ).exists()

    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.SUCCEEDED,
        source="poll_reconciliation",
    )

    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności został zrealizowany",
        action_url=f"/platnosci/{checkout.uuid}",
    ).exists()
    refund.refresh_from_db()
    assert refund.metadata["notifications"][f"refund:{refund.uuid}:succeeded"]


def test_demo_refund_failure_notifies_user(user):
    checkout = create_checkout(user)

    refund = create_refund_for_session(
        session=checkout,
        refund_type=PaymentRefundType.WITHDRAWAL,
        amount=checkout.amount,
        reason="Zwrot testowy po reklamacji.",
    )
    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.FAILED,
        source="poll_reconciliation",
    )

    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności się nie powiódł",
        action_url=f"/platnosci/{checkout.uuid}",
    ).exists()
    refund.refresh_from_db()
    assert refund.metadata["notifications"][f"refund:{refund.uuid}:failed"]


def test_subscription_ending_soon_notification_is_idempotent(user):
    checkout = create_checkout(user)
    subscription = PaymentSubscription.objects.get(checkout_session=checkout)
    subscription.current_period_end = timezone.now() + timedelta(days=2)
    subscription.save(update_fields=("current_period_end", "updated_at"))

    first_count = notify_payment_subscriptions_ending_soon(days=3, batch_size=20)
    second_count = notify_payment_subscriptions_ending_soon(days=3, batch_size=20)

    assert first_count == 1
    assert second_count == 0
    assert (
        UserNotification.objects.filter(
            user=user,
            type=UserNotificationType.PAYMENT_SUBSCRIPTION,
            title="Subskrypcja kończy się wkrótce",
            action_url="/profil/platnosci",
        ).count()
        == 1
    )
    assert PaymentProviderEvent.objects.filter(
        checkout_session=checkout,
        event_type=PaymentProviderEventType.SUBSCRIPTION_ENDING_SOON,
    ).exists()


def test_subscription_expiration_notifies_user(user):
    checkout = create_checkout(user)
    subscription = PaymentSubscription.objects.get(checkout_session=checkout)
    current_time = timezone.now()
    expired_at = current_time - timedelta(minutes=1)
    subscription.current_period_end = expired_at
    subscription.save(update_fields=("current_period_end", "updated_at"))
    PaymentEntitlement.objects.filter(checkout_session=checkout).update(
        expires_at=expired_at,
    )

    expired_count = expire_payment_subscriptions(now=current_time, batch_size=20)

    assert expired_count == 1
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_SUBSCRIPTION,
        title="Subskrypcja wygasła",
        action_url="/profil/platnosci",
    ).exists()
