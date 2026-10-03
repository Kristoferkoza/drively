from unittest.mock import patch

import pytest
from django.utils import timezone

from apps.payments.checkout_lifecycle import expire_stale_checkout_sessions
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentOrderStatus,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
    PaymentTransactionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentPrice,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentProviderEvent,
    PaymentRefund,
)
from apps.payments.providers.przelewy24 import Przelewy24Adapter
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import (
    SUBSCRIPTION_CHECKOUT_CONSENTS,
    create_payment_admin_user,
    settle_refund,
    subscription_checkout_payload,
)

pytestmark = pytest.mark.django_db


def create_checkout(client, **overrides):
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {
            "priceCode": "theory-monthly",
            "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
            **overrides,
        },
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def test_payment_admin_checkout_resolution_requires_staff(user):
    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="pending",
    )

    response = authenticated_client(user).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {"targetStatus": CheckoutSessionStatus.SUCCEEDED, "reason": "Wpłata bankowa."},
        format="json",
    )

    assert response.status_code == 403


def test_staff_can_mark_pending_checkout_as_paid(user):
    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="pending",
    )
    staff_client = authenticated_client(create_payment_admin_user("payment-admin@example.com"))

    response = staff_client.post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.SUCCEEDED,
            "reason": "Potwierdzono przelew poza bramką płatności.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == CheckoutSessionStatus.SUCCEEDED
    checkout_session.refresh_from_db()
    assert checkout_session.status == CheckoutSessionStatus.SUCCEEDED
    assert checkout_session.completed_at is not None
    assert checkout_session.access_granted is True
    assert checkout_session.transactions.latest("created_at").status == (
        PaymentTransactionStatus.SUCCEEDED
    )
    assert PaymentOrder.objects.get(checkout_session=checkout_session).status == (
        PaymentOrderStatus.PAID
    )
    assert PaymentEntitlement.objects.filter(
        user=user,
        checkout_session=checkout_session,
        code=THEORY_ACCESS_ENTITLEMENT,
    ).exists()
    event = PaymentProviderEvent.objects.filter(
        checkout_session=checkout_session,
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    ).get()
    assert event.payload["previousStatus"] == CheckoutSessionStatus.PENDING
    assert event.payload["reason"] == "Potwierdzono przelew poza bramką płatności."


def test_staff_can_mark_pending_checkout_as_failed(user):
    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="requires_action",
    )

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.FAILED,
            "reason": "Podejrzenie nadużycia, karta zgłoszona przez bank.",
        },
        format="json",
    )

    assert response.status_code == 200
    checkout_session.refresh_from_db()
    assert checkout_session.status == CheckoutSessionStatus.FAILED
    # The operator's note is internal: the payer reads a fixed sentence for the status.
    assert checkout_session.failure_reason == (
        "Płatność się nie powiodła. Jeśli pieniądze zeszły z konta, skontaktuj się z obsługą."
    )
    assert checkout_session.metadata["manualResolution"]["reason"] == (
        "Podejrzenie nadużycia, karta zgłoszona przez bank."
    )
    assert (
        PaymentProviderEvent.objects.get(
            checkout_session=checkout_session,
            provider=PaymentProvider.MANUAL,
            event_type=PaymentProviderEventType.CHECKOUT_FAILED,
        ).payload["reason"]
        == "Podejrzenie nadużycia, karta zgłoszona przez bank."
    )
    payer_view = authenticated_client(user).get(
        f"/api/v1/payments/checkout-sessions/{checkout_session.uuid}/"
    )
    assert payer_view.status_code == 200
    assert "nadużycia" not in str(payer_view.data)
    assert checkout_session.access_granted is False
    assert PaymentOrder.objects.get(checkout_session=checkout_session).status == (
        PaymentOrderStatus.FAILED
    )


def test_staff_cannot_resolve_terminal_checkout(user):
    checkout_session = create_checkout(authenticated_client(user))

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.FAILED,
            "reason": "Błędna próba zmiany opłaconego checkoutu.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == "checkout_already_final"


def test_staff_can_resolve_late_confirmed_expired_checkout_to_succeeded(user):
    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="pending",
    )
    checkout_session.expires_at = timezone.now() - timezone.timedelta(minutes=1)
    checkout_session.save(update_fields=("expires_at", "updated_at"))
    expire_stale_checkout_sessions(now=timezone.now(), batch_size=20)
    checkout_session.refresh_from_db()
    assert checkout_session.status == CheckoutSessionStatus.EXPIRED

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.SUCCEEDED,
            "reason": "Operator potwierdził przelew po wygaśnięciu sesji.",
        },
        format="json",
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == CheckoutSessionStatus.SUCCEEDED
    checkout_session.refresh_from_db()
    checkout_session.order.refresh_from_db()
    assert checkout_session.status == CheckoutSessionStatus.SUCCEEDED
    assert checkout_session.access_granted is True
    assert checkout_session.order.status == PaymentOrderStatus.PAID
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        status="ACTIVE",
    ).exists()


def test_late_confirmed_expired_checkout_reinstates_its_promotion_redemption(user):
    """Expiry cancels the redemption; the late confirmation must
    bring it back, or the buyer keeps a discount the code never counted."""
    price = PaymentPrice.objects.get(code="theory-monthly")
    PaymentPromotionCode.objects.create(
        code="THEORY20LATE",
        name="20% na teorię",
        discount_type=PaymentPromotionDiscountType.PERCENTAGE,
        discount_percent="20.00",
        applies_to_price=price,
    )
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload(
            "theory-monthly",
            promotionCode="theory20late",
            paymentScenario="pending",
        ),
        format="json",
    )
    assert response.status_code == 201
    checkout_session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    checkout_session.expires_at = timezone.now() - timezone.timedelta(minutes=1)
    checkout_session.save(update_fields=("expires_at", "updated_at"))
    expire_stale_checkout_sessions(now=timezone.now(), batch_size=20)
    redemption = PaymentPromotionRedemption.objects.get(checkout_session=checkout_session)
    assert redemption.status == PaymentPromotionRedemptionStatus.CANCELLED

    response = authenticated_client(
        create_payment_admin_user("payment-admin-promo@example.com")
    ).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.SUCCEEDED,
            "reason": "Operator potwierdził przelew po wygaśnięciu sesji.",
        },
        format="json",
    )

    assert response.status_code == 200, response.data
    redemption.refresh_from_db()
    assert redemption.status == PaymentPromotionRedemptionStatus.REDEEMED
    assert PaymentPromotionCode.objects.get(code="THEORY20LATE").redeemed_count == 1


def test_late_confirmed_expired_checkout_keeps_its_operator_order_id(user, settings):
    """The manual CHECKOUT_SUCCEEDED event must not shadow the
    operator's own event, or a genuinely paid session becomes unrefundable."""
    settings.PRZELEWY24_MERCHANT_ID = 12345
    settings.PRZELEWY24_POS_ID = 12345
    settings.PRZELEWY24_API_KEY = "test-api-key"
    settings.PRZELEWY24_CRC = "test-crc"
    settings.PRZELEWY24_SANDBOX = True

    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="pending",
    )
    checkout_session.provider = PaymentProvider.PRZELEWY24
    checkout_session.provider_reference = "sess-p24-late"
    checkout_session.expires_at = timezone.now() - timezone.timedelta(minutes=1)
    checkout_session.save(
        update_fields=("provider", "provider_reference", "expires_at", "updated_at"),
    )
    expire_stale_checkout_sessions(now=timezone.now(), batch_size=20)
    # The operator's own late webhook, recorded before settlement skipped it
    # because the session was already terminal.
    PaymentProviderEvent.objects.create(
        provider=PaymentProvider.PRZELEWY24,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        event_id="PRZELEWY24-sess-p24-late-987",
        status=PaymentProviderEventStatus.SKIPPED,
        checkout_session=checkout_session,
        payload={"orderId": 987},
    )

    response = authenticated_client(
        create_payment_admin_user("payment-admin-p24@example.com")
    ).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.SUCCEEDED,
            "reason": "Operator potwierdził przelew po wygaśnięciu sesji.",
        },
        format="json",
    )
    assert response.status_code == 200, response.data
    checkout_session.refresh_from_db()

    with patch.object(Przelewy24Adapter, "refund", return_value=None) as refund:
        create_refund_for_session(
            session=checkout_session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Zwrot po spóźnionym potwierdzeniu.",
        )

    refund.assert_called_once()
    intent = refund.call_args.args[0]
    assert intent.order_id == 987


def test_staff_cannot_resolve_expired_checkout_to_failed(user):
    checkout_session = create_checkout(
        authenticated_client(user),
        paymentScenario="pending",
    )
    checkout_session.expires_at = timezone.now() - timezone.timedelta(minutes=1)
    checkout_session.save(update_fields=("expires_at", "updated_at"))
    expire_stale_checkout_sessions(now=timezone.now(), batch_size=20)

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/resolve/",
        {
            "targetStatus": CheckoutSessionStatus.FAILED,
            "reason": "Nie ma powodu przenosić wygasłej sesji na nieudaną.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == "checkout_already_final"
    checkout_session.refresh_from_db()
    assert checkout_session.status == CheckoutSessionStatus.EXPIRED
    assert checkout_session.access_granted is False


def test_staff_can_create_direct_demo_refund(user):
    checkout_session = create_checkout(authenticated_client(user))
    refund_amount = max(1, checkout_session.amount // 2)

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/refunds/",
        {
            "refundType": PaymentRefundType.WITHDRAWAL,
            "amount": refund_amount,
            "reason": "Ręczny częściowy zwrot po decyzji supportu.",
        },
        format="json",
    )

    assert response.status_code == 201, response.data
    # Creation only starts the refund PENDING; the order and access
    # wait for apply_refund_verdict, not for the admin's own request.
    assert response.data["status"] == PaymentRefundStatus.PENDING
    assert response.data["amount"] == refund_amount
    assert response.data["refundType"] == PaymentRefundType.WITHDRAWAL
    refund = PaymentRefund.objects.get(uuid=response.data["uuid"])
    assert refund.metadata["createdByAdmin"]["email"] == "payment-admin@example.com"
    assert PaymentOrder.objects.get(checkout_session=checkout_session).status == (
        PaymentOrderStatus.PAID
    )

    settle_refund(refund)

    expected_order_status = (
        PaymentOrderStatus.PARTIALLY_REFUNDED
        if refund_amount < checkout_session.amount
        else PaymentOrderStatus.REFUNDED
    )
    assert PaymentOrder.objects.get(checkout_session=checkout_session).status == (
        expected_order_status
    )


def test_staff_must_pick_a_refund_type_for_direct_refund(user):
    checkout_session = create_checkout(authenticated_client(user))

    response = authenticated_client(create_payment_admin_user("payment-admin@example.com")).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/refunds/",
        {
            "amount": max(1, checkout_session.amount // 2),
            "reason": "Ręczny częściowy zwrot po decyzji supportu.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "refundType" in response.data


def test_payment_admin_refund_requires_staff(user):
    checkout_session = create_checkout(authenticated_client(user))

    response = authenticated_client(user).post(
        f"/api/v1/payments/admin/checkout-sessions/{checkout_session.uuid}/refunds/",
        {"amount": 500, "reason": "Nie powinno być dostępne dla użytkownika."},
        format="json",
    )

    assert response.status_code == 403
