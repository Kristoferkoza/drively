import pytest
from django.test import RequestFactory

from apps.payments.choices import PaymentCheckoutConsentType, PaymentProductType
from apps.payments.consents import (
    get_checkout_consent_definition,
    get_checkout_request_ip_address,
    get_checkout_request_user_agent,
)

factory = RequestFactory()


def test_ip_address_uses_the_forwarded_header_when_it_is_a_real_address():
    request = factory.post("/", HTTP_X_FORWARDED_FOR="203.0.113.5, 10.0.0.1")

    assert get_checkout_request_ip_address(request) == "203.0.113.5"


def test_ip_address_falls_back_to_remote_addr_without_a_forwarded_header():
    request = factory.post("/", REMOTE_ADDR="198.51.100.7")

    assert get_checkout_request_ip_address(request) == "198.51.100.7"


def test_ip_address_ignores_a_forged_non_ip_forwarded_header():
    """QA-PRAWO-002 security review. A client can send anything as
    X-Forwarded-For; a value that is not a real IP address must not be
    trusted, and must not reach PaymentCheckoutConsent.ip_address, where a
    malformed value fails the GenericIPAddressField on save(). A garbled
    header is treated as "we don't know", not silently swapped for
    REMOTE_ADDR (which behind a proxy is the proxy, not the buyer)."""
    request = factory.post(
        "/",
        HTTP_X_FORWARDED_FOR="not-an-address",
        REMOTE_ADDR="198.51.100.7",
    )

    assert get_checkout_request_ip_address(request) == ""


def test_ip_address_is_empty_when_nothing_usable_is_present():
    request = factory.post("/")
    request.META.pop("REMOTE_ADDR", None)

    assert get_checkout_request_ip_address(request) == ""


def test_user_agent_reads_the_header_verbatim():
    request = factory.post("/", HTTP_USER_AGENT="pytest-agent/1.0")

    assert get_checkout_request_user_agent(request) == "pytest-agent/1.0"


def test_consent_definition_uses_the_generic_digital_content_text_by_default():
    definition = get_checkout_consent_definition(
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
        PaymentProductType.DRIVER_ZONE_MATERIAL,
    )

    assert "cyfrowej" in definition["statement"]


@pytest.mark.parametrize(
    ("product_type", "expected_word"),
    (
        (PaymentProductType.COURSE_ENROLLMENT, "szkolenia"),
        (PaymentProductType.SCHOOL_SERVICE, "usługi"),
    ),
)
def test_consent_definition_overrides_the_statement_for_non_digital_products(
    product_type,
    expected_word,
):
    """QA-PRAWO-002 security review. A driving course or a school service is
    not digital content, so the stored evidence must not say it is."""
    definition = get_checkout_consent_definition(
        PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
        product_type,
    )

    assert expected_word in definition["statement"]
    assert "dostępu cyfrowego" not in definition["statement"]
