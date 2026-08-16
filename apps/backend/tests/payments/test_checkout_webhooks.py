import json
import time

import pytest
from django.test import override_settings

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentOrderStatus,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from apps.payments.constants import DEMO_WEBHOOK_TOLERANCE_SECONDS, THEORY_ACCESS_ENTITLEMENT
from apps.payments.demo_provider import build_demo_webhook_signature
from apps.payments.models import (
    PaymentBillingDocument,
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProviderEvent,
    PaymentSubscription,
    PaymentTransaction,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import (
    post_demo_webhook,
    subscription_checkout_payload,
)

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

    webhook_response = post_demo_webhook(
        {
            "eventId": "demo-webhook-checkout-paid-1",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
            "payload": {"scenario": "async-confirmation"},
        }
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
    # A provider retry is re-signed, so the second delivery carries its own
    # timestamp - the same envelope twice is a replay and is refused separately.
    now = int(time.time())
    first_response = post_demo_webhook(payload, timestamp=now - 1)
    second_response = post_demo_webhook(payload, timestamp=now)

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

    # The header used to be the secret itself; a bearer token is not a signature.
    webhook_response = post_demo_webhook(
        {
            "eventId": "demo-webhook-invalid-signature",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": create_response.data["providerReference"],
        },
        signature="test-webhook-secret",
    )

    assert webhook_response.status_code == 403
    session = PaymentCheckoutSession.objects.get(uuid=create_response.data["uuid"])
    assert session.status == CheckoutSessionStatus.PENDING
    assert session.access_granted is False


def pending_checkout_reference(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly", paymentScenario="pending"),
        format="json",
    )
    return response.data["uuid"], response.data["providerReference"]


def succeeded_event(reference, event_id):
    return {
        "eventId": event_id,
        "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        "providerReference": reference,
    }


def assert_nothing_was_granted(session_uuid):
    session = PaymentCheckoutSession.objects.get(uuid=session_uuid)
    assert session.status == CheckoutSessionStatus.PENDING
    assert session.access_granted is False


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_editing_one_field_of_the_body_invalidates_the_signature(user):
    """L26-SEC-11: the signature covers the body, so the amount is covered too.

    This is the whole point of the change. A header that only proves knowledge
    of a shared secret says nothing about what arrived with it, so whoever
    captured one request could resend it with any event they liked.
    """

    session_uuid, reference = pending_checkout_reference(user)
    signed_body = json.dumps(succeeded_event(reference, "demo-webhook-tampered")).encode()
    signature = build_demo_webhook_signature(body=signed_body, timestamp=int(time.time()))
    tampered_body = signed_body.replace(b"demo-webhook-tampered", b"demo-webhook-tampered-x")

    response = post_demo_webhook(None, body=tampered_body, signature=signature)

    assert response.status_code == 403
    assert_nothing_was_granted(session_uuid)


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_an_event_older_than_the_tolerance_is_refused(user):
    """A captured request has to stop working, and time is what stops it."""

    session_uuid, reference = pending_checkout_reference(user)
    stale = int(time.time()) - DEMO_WEBHOOK_TOLERANCE_SECONDS - 1

    response = post_demo_webhook(
        succeeded_event(reference, "demo-webhook-stale"),
        timestamp=stale,
    )

    assert response.status_code == 403
    assert_nothing_was_granted(session_uuid)


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_the_same_signature_cannot_be_sent_twice(user):
    """Inside the window the timestamp still passes, so the envelope is single use.

    A provider retry re-signs and is unaffected; that path is covered by the
    idempotency test above, which is what tells these two behaviours apart.
    """

    _session_uuid, reference = pending_checkout_reference(user)
    payload = succeeded_event(reference, "demo-webhook-replayed")
    body = json.dumps(payload).encode()
    signature = build_demo_webhook_signature(body=body, timestamp=int(time.time()))

    first = post_demo_webhook(None, body=body, signature=signature)
    replayed = post_demo_webhook(None, body=body, signature=signature)

    assert first.status_code == 200
    assert replayed.status_code == 403
    assert PaymentProviderEvent.objects.filter(event_id=payload["eventId"]).count() == 1


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
@pytest.mark.parametrize(
    "header",
    ["", "test-webhook-secret", "v1=deadbeef", "t=abc,v1=deadbeef", "t=0,v1="],
    ids=["empty", "bare-secret", "no-timestamp", "unparsable-timestamp", "no-digest"],
)
def test_a_header_that_is_not_a_signature_is_refused(user, header):
    session_uuid, reference = pending_checkout_reference(user)

    response = post_demo_webhook(
        succeeded_event(reference, f"demo-webhook-malformed-{len(header)}"),
        signature=header,
    )

    assert response.status_code == 403
    assert_nothing_was_granted(session_uuid)


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="")
def test_without_a_configured_secret_nothing_is_accepted(user):
    """An unset secret must close the endpoint, never open it."""

    session_uuid, reference = pending_checkout_reference(user)

    response = post_demo_webhook(succeeded_event(reference, "demo-webhook-no-secret"))

    assert response.status_code == 403
    assert_nothing_was_granted(session_uuid)
