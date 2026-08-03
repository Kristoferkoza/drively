"""L26-PAY-03 slice 1/3 - the checkout stops naming its operator by import.

The point of the seam is not that a lookup exists; it is that the checkout reads
the answer instead of hardcoding it, and that a code nobody implemented is
refused rather than quietly served by the demo. These tests hold both.
"""

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.test import override_settings

from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.checkouts import create_checkout_session_for_price
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentScenario,
    PaymentTransactionStatus,
)
from apps.payments.providers import (
    CheckoutIntent,
    UnknownPaymentProvider,
    get_active_provider_adapter,
    get_active_provider_code,
    get_provider_adapter,
    get_registered_provider_codes,
    register_provider_adapter,
)
from apps.payments.providers.registry import _ADAPTERS

pytestmark = pytest.mark.django_db

THEORY_PRICE_CODE = "theory-monthly"
FAKE_PROVIDER_CODE = "FAKEPSP"


class _RecordingAdapter:
    """An operator that answers instantly and remembers what it was asked."""

    code = FAKE_PROVIDER_CODE

    def __init__(self):
        self.intents: list[CheckoutIntent] = []

    def register_checkout(self, intent):
        self.intents.append(intent)
        return {
            "checkout_status": CheckoutSessionStatus.PENDING,
            "transaction_status": PaymentTransactionStatus.CREATED,
            "failure_reason": "",
            "completed_at": None,
            "processed_at": None,
        }

    def verify_webhook_signature(self, *, header: str, body: bytes) -> bool:
        return False


@pytest.fixture
def fake_provider():
    adapter = _RecordingAdapter()
    register_provider_adapter(adapter)
    try:
        yield adapter
    finally:
        _ADAPTERS.pop(FAKE_PROVIDER_CODE, None)


def test_the_demo_adapter_is_registered_under_its_own_code():
    assert get_provider_adapter(PaymentProvider.DEMO).code == PaymentProvider.DEMO
    assert PaymentProvider.DEMO in get_registered_provider_codes()


def test_an_unregistered_code_is_a_lookup_failure_not_a_demo_fallback():
    with pytest.raises(UnknownPaymentProvider):
        get_provider_adapter("nie-ma-takiego-operatora")


def test_the_lookup_is_case_and_whitespace_insensitive():
    """Deployment settings are typed by hand, and `demo` is the same operator."""
    assert get_provider_adapter("  demo  ").code == PaymentProvider.DEMO


@override_settings(PAYMENTS_PROVIDER="DEMO")
def test_the_active_adapter_follows_the_setting():
    assert get_active_provider_code() == PaymentProvider.DEMO
    assert get_active_provider_adapter().code == PaymentProvider.DEMO


@override_settings(PAYMENTS_PROVIDER="")
def test_an_empty_setting_still_means_the_demo():
    assert get_active_provider_adapter().code == PaymentProvider.DEMO


@override_settings(PAYMENTS_PROVIDER="PRZELEWY24")
def test_a_configured_operator_with_no_adapter_refuses_loudly():
    """The failure mode worth a test: a stack that looks healthy and charges nobody.

    Falling back to the demo here would accept real orders, mark them paid and
    move no money, which is worse than a checkout that will not open.
    """
    with pytest.raises(ImproperlyConfigured) as error:
        get_active_provider_adapter()

    assert "PRZELEWY24" in str(error.value)


def test_the_checkout_asks_the_configured_operator_and_records_it(user, fake_provider):
    sync_payment_catalog()

    with override_settings(PAYMENTS_PROVIDER=FAKE_PROVIDER_CODE):
        result = create_checkout_session_for_price(
            user=user,
            price_code=THEORY_PRICE_CODE,
            scenario=PaymentScenario.SUCCESS,
        )

    session = result.session
    assert session.provider == FAKE_PROVIDER_CODE
    # The operator's answer wins over the requested scenario: a real one decides
    # the status, and the demo only looked authoritative because it was the only
    # implementation.
    assert session.status == CheckoutSessionStatus.PENDING

    [intent] = fake_provider.intents
    assert intent.provider_reference == session.provider_reference
    assert intent.amount == session.amount
    assert intent.currency == session.currency


def test_the_demo_stays_the_default_and_its_checkout_is_unchanged(user):
    sync_payment_catalog()

    result = create_checkout_session_for_price(
        user=user,
        price_code=THEORY_PRICE_CODE,
        scenario=PaymentScenario.SUCCESS,
    )

    assert result.session.provider == PaymentProvider.DEMO
    assert result.session.status == CheckoutSessionStatus.SUCCEEDED
