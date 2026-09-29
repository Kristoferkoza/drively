from unittest.mock import patch

import pytest

from apps.payments.choices import (
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundType,
)
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentProviderEvent,
    PaymentRefund,
)
from apps.payments.providers.base import RefundIntent
from apps.payments.providers.demo import DemoProviderAdapter
from apps.payments.providers.przelewy24 import Przelewy24Adapter
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _configure_przelewy24(settings):
    settings.PRZELEWY24_MERCHANT_ID = 12345
    settings.PRZELEWY24_POS_ID = 12345
    settings.PRZELEWY24_API_KEY = "test-api-key"
    settings.PRZELEWY24_CRC = "test-crc"
    settings.PRZELEWY24_SANDBOX = True


REFUND_INTENT = RefundIntent(
    provider_reference="sess-1",
    order_id=987,
    amount=1999,
    currency="PLN",
    reference="sess-1-REFUND-1",
)


def test_przelewy24_refund_posts_the_operator_request(settings):
    _configure_przelewy24(settings)

    with patch("apps.payments.providers.przelewy24._request_json", return_value={}) as request_json:
        Przelewy24Adapter().refund(REFUND_INTENT)

    request_json.assert_called_once()
    url = request_json.call_args.args[0]
    assert url.endswith("/api/v1/transaction/refund")
    assert request_json.call_args.kwargs["method"] == "POST"
    payload = request_json.call_args.kwargs["payload"]
    assert payload["refunds"] == [{"orderId": 987, "sessionId": "sess-1", "amount": 1999}]


def test_przelewy24_refund_without_an_order_id_is_refused(settings):
    _configure_przelewy24(settings)

    with pytest.raises(PaymentCheckoutError):
        Przelewy24Adapter().refund(
            RefundIntent(
                provider_reference="sess-1",
                order_id=None,
                amount=1999,
                currency="PLN",
                reference="ref",
            )
        )


def test_przelewy24_refund_without_configuration_is_refused(settings):
    settings.PRZELEWY24_MERCHANT_ID = 0
    settings.PRZELEWY24_API_KEY = ""

    with pytest.raises(PaymentCheckoutError):
        Przelewy24Adapter().refund(REFUND_INTENT)


def test_demo_refund_is_a_noop():
    # No operator to ask, no exception, nothing to assert but that it returns.
    assert DemoProviderAdapter().refund(REFUND_INTENT) is None


def _succeeded_przelewy24_session(user, *, order_id=987):
    client = authenticated_client(user)
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    session.provider = PaymentProvider.PRZELEWY24
    session.provider_reference = "sess-p24"
    session.save(update_fields=("provider", "provider_reference", "updated_at"))
    PaymentProviderEvent.objects.create(
        provider=PaymentProvider.PRZELEWY24,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        event_id="PRZELEWY24-sess-p24-987",
        status=PaymentProviderEventStatus.PROCESSED,
        checkout_session=session,
        payload={"orderId": order_id},
    )
    return session


def test_refund_calls_the_operator_and_records_it_on_acceptance(user):
    session = _succeeded_przelewy24_session(user)

    with patch.object(Przelewy24Adapter, "refund", return_value=None) as refund:
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=session.amount,
            reason="Zwrot operatora.",
        )

    refund.assert_called_once()
    intent = refund.call_args.args[0]
    assert intent.order_id == 987
    assert intent.amount == session.amount
    assert intent.provider_reference == "sess-p24"
    assert PaymentRefund.objects.filter(checkout_session=session).count() == 1


def test_a_rejected_operator_refund_records_nothing(user):
    session = _succeeded_przelewy24_session(user)

    with (
        patch.object(
            Przelewy24Adapter,
            "refund",
            side_effect=PaymentCheckoutError("Operator odrzucił zwrot."),
        ),
        pytest.raises(PaymentCheckoutError),
    ):
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=session.amount,
            reason="Zwrot operatora.",
        )

    assert PaymentRefund.objects.filter(checkout_session=session).count() == 0
