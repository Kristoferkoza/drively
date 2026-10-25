import pytest
from django.utils import timezone

from apps.payments.checkout_lifecycle import expire_stale_checkout_sessions
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentOrderStatus,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
    PaymentTransactionStatus,
)
from apps.payments.constants import (
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentTransaction,
)
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import settle_refund, subscription_checkout_payload

pytestmark = pytest.mark.django_db


def test_pending_checkout_creates_pending_order(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "PENDING"
    assert response.data["orderStatus"] == PaymentOrderStatus.PENDING_PAYMENT
    assert PaymentOrder.objects.get(uuid=response.data["orderUuid"]).status == (
        PaymentOrderStatus.PENDING_PAYMENT
    )


def test_full_refund_updates_order_and_revokes_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy",
    )
    refund = settle_refund(refund)
    detail_response = authenticated_client(user).get(
        f"/api/v1/payments/checkout-sessions/{session.uuid}/",
    )

    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert refund.amount == 15
    assert refund.platform_fee_amount == 0
    assert refund.provider_fee_amount == 0
    assert refund.seller_amount == 15
    assert PaymentRefund.objects.filter(checkout_session=session).count() == 1
    assert session.order.status == PaymentOrderStatus.REFUNDED
    assert not PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()
    assert detail_response.status_code == 200
    assert detail_response.data["refundedAmount"] == 15
    assert detail_response.data["orderStatus"] == PaymentOrderStatus.REFUNDED
    assert detail_response.data["accessGranted"] is False
    assert len(detail_response.data["refunds"]) == 1
    refund_data = detail_response.data["refunds"][0]
    assert refund_data["uuid"] == str(refund.uuid)
    assert refund_data["checkoutSessionUuid"] == str(session.uuid)
    assert refund_data["orderUuid"] == str(session.order.uuid)
    assert refund_data["transactionUuid"] == str(refund.transaction.uuid)
    assert refund_data["provider"] == "DEMO"
    assert refund_data["providerReference"] == refund.provider_reference
    assert refund_data["status"] == PaymentRefundStatus.SUCCEEDED
    assert refund_data["amount"] == 15
    assert refund_data["platformFeeAmount"] == 0
    assert refund_data["providerFeeAmount"] == 0
    assert refund_data["sellerAmount"] == 15
    assert refund_data["currency"] == "PLN"
    assert refund_data["reason"] == "Zwrot testowy"
    assert refund_data["processedAt"] is not None
    assert refund_data["createdAt"] is not None
    assert set(
        PaymentProviderEvent.objects.filter(refund=refund).values_list(
            "event_type",
            flat=True,
        )
    ) == {
        PaymentProviderEventType.REFUND_CREATED,
        PaymentProviderEventType.REFUND_SUCCEEDED,
    }


def test_partial_refund_keeps_access_and_marks_order_partially_refunded(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-yearly"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        amount=25,
        reason="Częściowy zwrot testowy",
    )
    refund = settle_refund(refund)
    session.order.refresh_from_db()
    session.refresh_from_db()

    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert session.order.status == PaymentOrderStatus.PARTIALLY_REFUNDED
    assert session.access_granted is True
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=PREMIUM_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()


def test_expire_stale_checkout_sessions_closes_pending_order_without_access(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    assert response.status_code == 201

    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    expired_at = timezone.now()
    session.expires_at = expired_at - timezone.timedelta(minutes=1)
    session.save(update_fields=("expires_at", "updated_at"))

    expired_count = expire_stale_checkout_sessions(now=expired_at, batch_size=20)

    session.refresh_from_db()
    transaction = PaymentTransaction.objects.get(checkout_session=session)
    session.order.refresh_from_db()
    event = PaymentProviderEvent.objects.get(
        event_id=f"{session.provider_reference}:CHECKOUT_EXPIRED:auto-expire",
    )

    assert expired_count == 1
    assert session.status == CheckoutSessionStatus.EXPIRED
    assert session.access_granted is False
    assert session.failure_reason == ("Czas na zapłatę minął, zanim płatność została potwierdzona.")
    assert session.metadata["expiredBy"] == "checkout_expiration"
    assert transaction.status == PaymentTransactionStatus.EXPIRED
    assert transaction.metadata["expiredBy"] == "checkout_expiration"
    assert session.order.status == PaymentOrderStatus.EXPIRED
    assert session.order.closed_at is not None
    assert event.status == PaymentProviderEventStatus.PROCESSED
    assert event.event_type == PaymentProviderEventType.CHECKOUT_EXPIRED
    assert event.transaction == transaction
    assert event.payload["previousStatus"] == CheckoutSessionStatus.PENDING
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_expire_stale_checkout_sessions_skips_future_and_terminal_checkouts(user):
    client = authenticated_client(user)
    pending_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    paid_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-14-days"),
        format="json",
    )
    assert pending_response.status_code == 201
    assert paid_response.status_code == 201

    now = timezone.now()
    paid_session = PaymentCheckoutSession.objects.get(uuid=paid_response.data["uuid"])
    paid_session.expires_at = now - timezone.timedelta(minutes=1)
    paid_session.save(update_fields=("expires_at", "updated_at"))

    expired_count = expire_stale_checkout_sessions(now=now, batch_size=20)

    pending_session = PaymentCheckoutSession.objects.get(
        uuid=pending_response.data["uuid"],
    )
    paid_session.refresh_from_db()

    assert expired_count == 0
    assert pending_session.status == CheckoutSessionStatus.PENDING
    assert paid_session.status == CheckoutSessionStatus.SUCCEEDED
