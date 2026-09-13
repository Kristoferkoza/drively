import pytest

from apps.payments.choices import PaymentRefundType
from apps.payments.models import PaymentCheckoutSession, PaymentRefund
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import (
    SUBSCRIPTION_CHECKOUT_CONSENTS,
    create_payment_admin_user,
)

pytestmark = pytest.mark.django_db


ADMIN_LIST_ENDPOINTS = [
    "/api/v1/payments/admin/checkout-sessions/",
    "/api/v1/payments/admin/orders/",
    "/api/v1/payments/admin/transactions/",
    "/api/v1/payments/admin/subscriptions/",
    "/api/v1/payments/admin/entitlements/",
    "/api/v1/payments/admin/refunds/",
    "/api/v1/payments/admin/provider-events/",
]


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


@pytest.mark.parametrize("endpoint", ADMIN_LIST_ENDPOINTS)
def test_payment_admin_operational_lists_require_staff(user, endpoint):
    response = authenticated_client(user).get(endpoint)

    assert response.status_code == 403


def test_staff_can_read_payment_operational_lists(user):
    checkout_session = create_checkout(authenticated_client(user))
    refund_amount = max(1, checkout_session.amount // 2)
    refund = create_refund_for_session(
        session=checkout_session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        amount=refund_amount,
        reason="Zwrot testowy dla list operacyjnych.",
    )
    staff_client = authenticated_client(create_payment_admin_user("payment-list-admin@example.com"))

    checkout_response = staff_client.get(
        "/api/v1/payments/admin/checkout-sessions/",
        {"status": checkout_session.status, "userEmail": "driver@"},
    )
    order_response = staff_client.get(
        "/api/v1/payments/admin/orders/",
        {"status": checkout_session.order.status, "limit": 1},
    )
    transaction_response = staff_client.get(
        "/api/v1/payments/admin/transactions/",
        {"status": checkout_session.transactions.latest("created_at").status},
    )
    subscription_response = staff_client.get(
        "/api/v1/payments/admin/subscriptions/",
        {"productCode": "theory-access"},
    )
    entitlement_response = staff_client.get(
        "/api/v1/payments/admin/entitlements/",
        {"userEmail": user.email},
    )
    refund_response = staff_client.get(
        "/api/v1/payments/admin/refunds/",
        {"status": refund.status},
    )
    event_response = staff_client.get(
        "/api/v1/payments/admin/provider-events/",
        {"limit": 3},
    )

    assert checkout_response.status_code == 200
    assert checkout_response.data["items"][0]["uuid"] == str(checkout_session.uuid)
    assert checkout_response.data["items"][0]["orderStatus"] == checkout_session.order.status

    assert order_response.status_code == 200
    assert order_response.data["items"][0]["checkoutSessionUuid"] == str(checkout_session.uuid)
    assert order_response.data["items"][0]["userEmail"] == user.email
    assert order_response.data["totalCount"] == 1

    assert transaction_response.status_code == 200
    assert transaction_response.data["items"][0]["checkoutSessionUuid"] == str(
        checkout_session.uuid
    )
    assert transaction_response.data["items"][0]["productCode"] == "theory-access"

    assert subscription_response.status_code == 200
    assert subscription_response.data["items"][0]["checkoutSessionUuid"] == str(
        checkout_session.uuid
    )

    assert entitlement_response.status_code == 200
    assert entitlement_response.data["items"][0]["checkoutSessionUuid"] == str(
        checkout_session.uuid
    )

    assert refund_response.status_code == 200
    assert PaymentRefund.objects.get(uuid=refund_response.data["items"][0]["uuid"]) == refund

    assert event_response.status_code == 200
    assert len(event_response.data["items"]) <= 3
    assert event_response.data["items"][0]["checkoutSessionUuid"] == str(checkout_session.uuid)
