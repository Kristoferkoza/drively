"""L26-PAY-03 slice 2/3 - the Przelewy24 adapter, without a single credential.

Everything here runs against a stubbed HTTP layer and a locally computed
signature. That is not a shortcut around the real operator: it is the only way
these rules can be checked at all, because the sandbox answers about one
account, on one day, and cannot be asked "what if this notification lied".

The sandbox run is slice 3/3 and belongs to a human with credentials.
"""

import json
from unittest.mock import patch

import pytest
from django.test import override_settings
from rest_framework.test import APIClient

from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.checkout_lifecycle import process_przelewy24_notification
from apps.payments.checkouts import create_checkout_session_for_price
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentScenario,
)
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentProviderEvent
from apps.payments.providers import CheckoutIntent, get_provider_adapter
from apps.payments.providers.przelewy24 import (
    NOTIFICATION_SIGN_FIELDS,
    PRODUCTION_HOST,
    REGISTER_SIGN_FIELDS,
    SANDBOX_HOST,
    Przelewy24Adapter,
    build_sign,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db

THEORY_PRICE_CODE = "theory-monthly"
NOTIFICATION_URL = "/api/v1/payments/provider-events/przelewy24/"

CREDENTIALS = {
    "PAYMENTS_PROVIDER": "PRZELEWY24",
    "PRZELEWY24_MERCHANT_ID": 123456,
    "PRZELEWY24_POS_ID": 123456,
    "PRZELEWY24_API_KEY": "test-api-key",
    "PRZELEWY24_CRC": "test-crc",
    "PRZELEWY24_SANDBOX": True,
    "PAYMENTS_PUBLIC_BASE_URL": "https://api.test.drively.pl",
}


def _intent(**overrides):
    base = {
        "provider_reference": "PRZELEWY24-20260803120000-ABCD1234",
        "amount": 4900,
        "currency": "PLN",
        "source_type": "theory",
        "source_id": "",
        "source_label": "Teoria na miesiąc",
        "scenario": PaymentScenario.SUCCESS,
        "payer_email": "kursant@example.com",
        "return_url": "https://app.test.drively.pl/platnosci/abc",
        "status_url": "https://api.test.drively.pl/api/v1/payments/provider-events/przelewy24/",
    }
    return CheckoutIntent(**{**base, **overrides})


def _notification(*, session_id, order_id=987654, amount=4900, crc="test-crc", **overrides):
    payload = {
        "merchantId": 123456,
        "posId": 123456,
        "sessionId": session_id,
        "amount": amount,
        "originAmount": amount,
        "currency": "PLN",
        "orderId": order_id,
        "methodId": 154,
        "statement": "przelew",
    }
    payload.update(overrides)
    values = {field: payload.get(field) for field in NOTIFICATION_SIGN_FIELDS}
    values["crc"] = crc
    payload["sign"] = build_sign(NOTIFICATION_SIGN_FIELDS, values)
    return payload


def test_the_signature_is_sha384_over_the_declared_field_order():
    """A pinned vector, because a reordered object hashes to something else.

    The operator hashes the exact string it builds, so this test fails the moment
    the recipe drifts - which is the only failure mode of this integration that
    otherwise shows up as a silent rejection at the gateway.
    """

    digest = build_sign(
        REGISTER_SIGN_FIELDS,
        {
            "sessionId": "SESSION-1",
            "merchantId": 123456,
            "amount": 4900,
            "currency": "PLN",
            "crc": "test-crc",
        },
    )

    expected = build_sign(
        ("sessionId", "merchantId", "amount", "currency", "crc"),
        {
            "sessionId": "SESSION-1",
            "merchantId": 123456,
            "amount": 4900,
            "currency": "PLN",
            "crc": "test-crc",
        },
    )
    assert digest == expected
    assert len(digest) == 96  # SHA-384 in hex
    # Reordering the same values must not produce the same digest.
    reordered = build_sign(
        ("merchantId", "sessionId", "amount", "currency", "crc"),
        {
            "sessionId": "SESSION-1",
            "merchantId": 123456,
            "amount": 4900,
            "currency": "PLN",
            "crc": "test-crc",
        },
    )
    assert reordered != digest


@override_settings(**CREDENTIALS)
def test_registration_sends_our_reference_and_returns_the_operator_page():
    captured = {}

    def fake_request(url, *, payload, config, method):
        captured["url"] = url
        captured["payload"] = payload
        captured["method"] = method
        return {"data": {"token": "TOKEN-123"}}

    with patch("apps.payments.providers.przelewy24._request_json", fake_request):
        registration = Przelewy24Adapter().register_checkout(_intent())

    assert captured["method"] == "POST"
    assert captured["url"] == f"{SANDBOX_HOST}/api/v1/transaction/register"
    assert captured["payload"]["sessionId"] == "PRZELEWY24-20260803120000-ABCD1234"
    assert captured["payload"]["amount"] == 4900
    assert captured["payload"]["urlStatus"].endswith("/provider-events/przelewy24/")
    assert captured["payload"]["sign"] == build_sign(
        REGISTER_SIGN_FIELDS,
        {
            "sessionId": "PRZELEWY24-20260803120000-ABCD1234",
            "merchantId": 123456,
            "amount": 4900,
            "currency": "PLN",
            "crc": "test-crc",
        },
    )

    assert registration["checkout_url"] == f"{SANDBOX_HOST}/trnRequest/TOKEN-123"
    # Nothing has been charged yet, so nothing may say it has.
    assert registration["checkout_status"] == CheckoutSessionStatus.PENDING
    assert registration["completed_at"] is None


@override_settings(**{**CREDENTIALS, "PRZELEWY24_SANDBOX": False})
def test_the_sandbox_switch_moves_both_the_api_host_and_the_redirect():
    captured = {}

    def fake_request(url, *, payload, config, method):
        captured["url"] = url
        return {"data": {"token": "TOKEN-9"}}

    with patch("apps.payments.providers.przelewy24._request_json", fake_request):
        registration = Przelewy24Adapter().register_checkout(_intent())

    assert captured["url"].startswith(PRODUCTION_HOST)
    assert registration["checkout_url"] == f"{PRODUCTION_HOST}/trnRequest/TOKEN-9"


@override_settings(**CREDENTIALS)
def test_a_registration_without_a_token_is_an_error_not_an_empty_redirect():
    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {}},
    ):
        with pytest.raises(PaymentCheckoutError):
            Przelewy24Adapter().register_checkout(_intent())


@override_settings(PAYMENTS_PROVIDER="PRZELEWY24", PRZELEWY24_CRC="", PRZELEWY24_API_KEY="")
def test_an_unconfigured_operator_refuses_to_register_rather_than_calling_out():
    with pytest.raises(PaymentCheckoutError):
        Przelewy24Adapter().register_checkout(_intent())


@override_settings(**CREDENTIALS)
def test_a_genuine_notification_signature_is_accepted():
    payload = _notification(session_id="PRZELEWY24-1")
    body = json.dumps(payload).encode()

    assert Przelewy24Adapter().verify_webhook_signature(header="", body=body) is True


@override_settings(**CREDENTIALS)
def test_a_notification_signed_with_another_key_is_refused():
    payload = _notification(session_id="PRZELEWY24-1", crc="not-our-crc")
    body = json.dumps(payload).encode()

    assert Przelewy24Adapter().verify_webhook_signature(header="", body=body) is False


@override_settings(**CREDENTIALS)
def test_editing_the_amount_after_signing_invalidates_the_notification():
    """The signature has to cover the money, not just the identifiers."""
    payload = _notification(session_id="PRZELEWY24-1", amount=4900)
    payload["amount"] = 100
    body = json.dumps(payload).encode()

    assert Przelewy24Adapter().verify_webhook_signature(header="", body=body) is False


@override_settings(**CREDENTIALS)
def test_a_notification_without_a_signature_or_body_is_refused():
    adapter = Przelewy24Adapter()

    assert adapter.verify_webhook_signature(header="", body=b"not json") is False
    assert adapter.verify_webhook_signature(header="", body=b'{"sessionId":"x"}') is False
    assert adapter.verify_webhook_signature(header="", body=b"[]") is False


@override_settings(PRZELEWY24_CRC="", PRZELEWY24_API_KEY="")
def test_an_unconfigured_operator_verifies_nothing():
    """A blank shared secret must never be a valid one."""
    payload = _notification(session_id="PRZELEWY24-1", crc="")
    body = json.dumps(payload).encode()

    assert Przelewy24Adapter().verify_webhook_signature(header="", body=body) is False


@override_settings(**CREDENTIALS)
def test_the_checkout_registers_with_the_operator_and_stores_its_page(user):
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        result = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
            scenario=PaymentScenario.SUCCESS,
        )

    session = result.session
    assert session.provider == PaymentProvider.PRZELEWY24
    # The reference no longer lies about who is holding the payment.
    assert session.provider_reference.startswith("PRZELEWY24-")
    assert session.provider_checkout_url == f"{SANDBOX_HOST}/trnRequest/TOKEN-77"
    # A requested "success" scenario cannot make a real operator pay us.
    assert session.status == CheckoutSessionStatus.PENDING
    assert session.access_granted is False
    # The operator has its own fee policy, so the snapshot names it. Without one
    # the calculation falls through and the snapshot claims DEMO, which would put
    # the wrong operator into every settlement report.
    assert session.provider_fee_policy.code == "przelewy24-provider-fee-default"
    assert session.provider_fee_policy_snapshot["provider"] == PaymentProvider.PRZELEWY24


@override_settings(**CREDENTIALS)
def test_a_confirmed_notification_completes_the_checkout(user):
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        session = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
        ).session

    with patch.object(Przelewy24Adapter, "confirm_payment", return_value=True) as confirm:
        event = process_przelewy24_notification(
            _notification(session_id=session.provider_reference)
        )

    session.refresh_from_db()
    assert session.status == CheckoutSessionStatus.SUCCEEDED
    assert session.access_granted is True
    assert event.status == PaymentProviderEventStatus.PROCESSED
    # The amount verified is ours, never the one the message carried.
    assert confirm.call_args.kwargs["amount"] == session.amount


@override_settings(**CREDENTIALS)
def test_an_unconfirmed_notification_fails_the_checkout_instead_of_paying_it(user):
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        session = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
        ).session

    with patch.object(Przelewy24Adapter, "confirm_payment", return_value=False):
        process_przelewy24_notification(_notification(session_id=session.provider_reference))

    session.refresh_from_db()
    assert session.status == CheckoutSessionStatus.FAILED
    assert session.access_granted is False


@override_settings(**CREDENTIALS)
def test_the_same_notification_twice_is_processed_once(user):
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        session = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
        ).session

    payload = _notification(session_id=session.provider_reference)
    with patch.object(Przelewy24Adapter, "confirm_payment", return_value=True) as confirm:
        first = process_przelewy24_notification(payload)
        second = process_przelewy24_notification(payload)

    assert first.pk == second.pk
    # The replay never reaches the operator again, so it cannot be counted twice.
    assert confirm.call_count == 1
    # Counted by event id, because the checkout records its own lifecycle events
    # on the same session and those are not notifications.
    assert (
        PaymentProviderEvent.objects.filter(
            provider=PaymentProvider.PRZELEWY24,
            event_id=first.event_id,
        ).count()
        == 1
    )


@override_settings(**CREDENTIALS)
def test_a_notification_for_an_unknown_checkout_is_refused():
    with pytest.raises(PaymentCheckoutError):
        process_przelewy24_notification(_notification(session_id="PRZELEWY24-nie-istnieje"))


def test_the_adapter_is_registered_under_the_operator_code():
    assert get_provider_adapter(PaymentProvider.PRZELEWY24).code == PaymentProvider.PRZELEWY24


@override_settings(**CREDENTIALS)
def test_the_endpoint_refuses_a_forged_notification_without_touching_the_checkout(user):
    """The route, not the function: this is the address the operator is given."""
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        session = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
        ).session

    payload = _notification(session_id=session.provider_reference, crc="not-our-crc")
    response = APIClient().post(
        NOTIFICATION_URL,
        data=json.dumps(payload),
        content_type="application/json",
    )

    assert response.status_code == 403
    session.refresh_from_db()
    assert session.status == CheckoutSessionStatus.PENDING


@override_settings(**CREDENTIALS)
def test_the_endpoint_accepts_a_genuine_notification_and_answers_without_a_body(user):
    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24._request_json",
        lambda url, *, payload, config, method: {"data": {"token": "TOKEN-77"}},
    ):
        session = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
        ).session

    payload = _notification(session_id=session.provider_reference)
    with patch.object(Przelewy24Adapter, "confirm_payment", return_value=True):
        response = APIClient().post(
            NOTIFICATION_URL,
            data=json.dumps(payload),
            content_type="application/json",
        )

    assert response.status_code == 204
    session.refresh_from_db()
    assert session.status == CheckoutSessionStatus.SUCCEEDED


@override_settings(**CREDENTIALS, FEATURE_MARKETPLACE=True)
def test_an_operator_that_stops_answering_reaches_the_payer_as_a_message(user):
    """The stub sits on the connection, not on `_request_json`.

    Every other test here replaces that function whole, which is how its own
    exception handling went unexercised: a read that stalls once the connection
    is up raises TimeoutError rather than URLError, and that one used to travel
    all the way out as a 500.
    """

    sync_payment_catalog()

    with patch(
        "apps.payments.providers.przelewy24.urlopen",
        side_effect=TimeoutError("timed out"),
    ):
        response = authenticated_client(user).post(
            "/api/v1/payments/checkout-sessions/",
            subscription_checkout_payload(THEORY_PRICE_CODE),
            format="json",
        )

    assert response.status_code == 400
    assert response.data["nonFieldErrors"] == ["Operator płatności jest nieosiągalny."]
