import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.payments.choices import PaymentCheckoutConsentType
from apps.payments.models import PaymentCheckoutSession, PaymentRefund
from apps.payments.refunds import create_demo_refund_for_session
from tests.payments.helpers import grant_payment_admin

pytestmark = pytest.mark.django_db


SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]


ADMIN_LIST_ENDPOINTS = [
    "/api/v1/payments/admin/checkout-sessions/",
    "/api/v1/payments/admin/orders/",
    "/api/v1/payments/admin/transactions/",
    "/api/v1/payments/admin/subscriptions/",
    "/api/v1/payments/admin/entitlements/",
    "/api/v1/payments/admin/refunds/",
    "/api/v1/payments/admin/provider-events/",
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_staff_user():
    return grant_payment_admin(
        get_user_model().objects.create_user(
            email="payment-list-admin@example.com",
            password="StrongPass123!",
            is_staff=True,
        )
    )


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
    refund = create_demo_refund_for_session(
        session=checkout_session,
        amount=refund_amount,
        reason="Zwrot testowy dla list operacyjnych.",
    )
    staff_client = authenticated_client(create_staff_user())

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
    assert checkout_response.data[0]["uuid"] == str(checkout_session.uuid)
    assert checkout_response.data[0]["orderStatus"] == checkout_session.order.status

    assert order_response.status_code == 200
    assert order_response.data[0]["checkoutSessionUuid"] == str(checkout_session.uuid)
    assert order_response.data[0]["userEmail"] == user.email
    assert len(order_response.data) == 1

    assert transaction_response.status_code == 200
    assert transaction_response.data[0]["checkoutSessionUuid"] == str(checkout_session.uuid)
    assert transaction_response.data[0]["productCode"] == "theory-access"

    assert subscription_response.status_code == 200
    assert subscription_response.data[0]["checkoutSessionUuid"] == str(checkout_session.uuid)

    assert entitlement_response.status_code == 200
    assert entitlement_response.data[0]["checkoutSessionUuid"] == str(checkout_session.uuid)

    assert refund_response.status_code == 200
    assert PaymentRefund.objects.get(uuid=refund_response.data[0]["uuid"]) == refund

    assert event_response.status_code == 200
    assert len(event_response.data) <= 3
    assert event_response.data[0]["checkoutSessionUuid"] == str(checkout_session.uuid)
