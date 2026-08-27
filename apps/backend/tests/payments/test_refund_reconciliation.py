"""QA-OPS-005 D2: the automatic half of getting a PENDING refund to a terminal
status. DemoProviderAdapter answers immediately, so a demo refund settles in
one pass; Przelewy24Adapter has no real answer yet (L26-PAY-03 slice 3/3), so
its refund must stay PENDING without blocking the demo refunds behind it in
the same batch.
"""

from unittest.mock import patch

import pytest
from django.core.management import call_command

from apps.payments.choices import (
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.models import PaymentCheckoutSession, PaymentProviderEvent
from apps.payments.providers.przelewy24 import Przelewy24Adapter
from apps.payments.refunds import create_refund_for_session, reconcile_pending_refunds
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _create_paid_checkout(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def _configure_przelewy24(settings):
    settings.PRZELEWY24_MERCHANT_ID = 12345
    settings.PRZELEWY24_POS_ID = 12345
    settings.PRZELEWY24_API_KEY = "test-api-key"
    settings.PRZELEWY24_CRC = "test-crc"
    settings.PRZELEWY24_SANDBOX = True


def _succeeded_przelewy24_session(user, *, order_id=987):
    session = _create_paid_checkout(user)
    session.provider = PaymentProvider.PRZELEWY24
    session.provider_reference = f"sess-p24-{user.pk}"
    session.save(update_fields=("provider", "provider_reference", "updated_at"))
    PaymentProviderEvent.objects.create(
        provider=PaymentProvider.PRZELEWY24,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        event_id=f"PRZELEWY24-sess-p24-{user.pk}-{order_id}",
        status=PaymentProviderEventStatus.PROCESSED,
        checkout_session=session,
        payload={"orderId": order_id},
    )
    return session


def test_reconcile_pending_refunds_settles_a_demo_refund(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )
    assert refund.status == PaymentRefundStatus.PENDING

    reconciled_count = reconcile_pending_refunds(batch_size=20)

    assert reconciled_count == 1
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert refund.metadata["confirmedBy"]["source"] == "poll_reconciliation"


def test_reconcile_pending_refunds_leaves_przelewy24_refund_pending_and_continues(user, settings):
    _configure_przelewy24(settings)
    p24_session = _succeeded_przelewy24_session(user)
    with patch.object(Przelewy24Adapter, "refund", return_value=None):
        p24_refund = create_refund_for_session(
            session=p24_session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=p24_session.amount,
            reason="Zwrot operatora.",
        )

    other_user = create_user(email="second-driver@example.com")
    demo_session = _create_paid_checkout(other_user)
    demo_refund = create_refund_for_session(
        session=demo_session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )

    reconciled_count = reconcile_pending_refunds(batch_size=20)

    p24_refund.refresh_from_db()
    demo_refund.refresh_from_db()
    assert reconciled_count == 1
    assert p24_refund.status == PaymentRefundStatus.PENDING
    assert demo_refund.status == PaymentRefundStatus.SUCCEEDED


def test_reconcile_pending_refunds_command_settles_a_demo_refund(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )

    call_command("reconcile_pending_refunds")

    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
