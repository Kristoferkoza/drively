import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentOrderStatus,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentBillingDocument,
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProviderEvent,
    PaymentSubscription,
    PaymentTransaction,
)
from tests.payments.helpers import authenticated_client, subscription_checkout_payload

pytestmark = pytest.mark.django_db


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_confirms_pending_checkout_and_grants_access(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    assert create_response.status_code == 201
    assert create_response.data["status"] == CheckoutSessionStatus.PENDING

    webhook_response = APIClient().post(
        "/api/v1/payments/provider-events/demo/",
        {
            "eventId": "demo-webhook-checkout-paid-1",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
            "payload": {"scenario": "async-confirmation"},
        },
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )

    assert webhook_response.status_code == 200
    assert webhook_response.data["status"] == PaymentProviderEventStatus.PROCESSED
    assert webhook_response.data["checkoutStatus"] == CheckoutSessionStatus.SUCCEEDED
    assert webhook_response.data["latestTransactionStatus"] == (PaymentTransactionStatus.SUCCEEDED)

    session = PaymentCheckoutSession.objects.get(uuid=create_response.data["uuid"])
    assert session.status == CheckoutSessionStatus.SUCCEEDED
    assert session.access_granted is True
    assert session.order.status == PaymentOrderStatus.PAID
    transaction = PaymentTransaction.objects.get(checkout_session=session)
    assert transaction.provider_fee_amount == session.provider_fee_amount
    assert PaymentEntitlement.objects.filter(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
    ).exists()
    assert PaymentSubscription.objects.filter(user=user).exists()
    assert PaymentBillingDocument.objects.filter(
        user=user,
        checkout_session=session,
    ).exists()


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_is_idempotent_for_repeated_event(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    payload = {
        "eventId": "demo-webhook-checkout-paid-idempotent",
        "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        "providerReference": create_response.data["providerReference"],
    }
    client = APIClient()

    first_response = client.post(
        "/api/v1/payments/provider-events/demo/",
        payload,
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )
    second_response = client.post(
        "/api/v1/payments/provider-events/demo/",
        payload,
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="test-webhook-secret",
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 200
    assert PaymentProviderEvent.objects.filter(event_id=payload["eventId"]).count() == 1
    assert (
        PaymentEntitlement.objects.filter(
            user=user,
            code=THEORY_ACCESS_ENTITLEMENT,
        ).count()
        == 1
    )
    assert PaymentSubscription.objects.filter(user=user).count() == 1


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_demo_webhook_rejects_invalid_signature(user):
    create_response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )

    webhook_response = APIClient().post(
        "/api/v1/payments/provider-events/demo/",
        {
            "eventId": "demo-webhook-invalid-signature",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
        },
        format="json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE="wrong-secret",
    )

    assert webhook_response.status_code == 403
    session = PaymentCheckoutSession.objects.get(uuid=create_response.data["uuid"])
    assert session.status == CheckoutSessionStatus.PENDING
    assert session.access_granted is False
