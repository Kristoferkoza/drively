import hashlib
import hmac
import time
from typing import TYPE_CHECKING

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from .choices import (
    CheckoutSessionStatus,
    PaymentProviderEventType,
    PaymentScenario,
    PaymentTransactionStatus,
)
from .constants import DEMO_WEBHOOK_TOLERANCE_SECONDS
from .exceptions import PaymentCheckoutError

if TYPE_CHECKING:
    from .providers.base import CheckoutRegistration


def get_demo_webhook_secret() -> str:
    configured_secret = getattr(settings, "PAYMENTS_DEMO_WEBHOOK_SECRET", "")
    return str(configured_secret) if configured_secret else ""


def build_demo_webhook_signature(*, body: bytes, timestamp: int) -> str:
    """The header a sender puts on a webhook: `t=<unix>,v1=<hex hmac>`.

    The signed string is the timestamp, a dot and the raw body, so neither half can be moved to another.
    """

    secret = get_demo_webhook_secret()
    signed_payload = f"{timestamp}.".encode() + body
    digest = hmac.new(secret.encode(), signed_payload, hashlib.sha256).hexdigest()
    return f"t={timestamp},v1={digest}"


def _parse_signature_header(header: str) -> tuple[int, str] | None:
    timestamp = ""
    digest = ""
    for part in str(header).split(","):
        key, _, value = part.strip().partition("=")
        if key == "t":
            timestamp = value
        elif key == "v1":
            digest = value
    if not timestamp.isdigit() or not digest:
        return None
    return int(timestamp), digest


def verify_demo_webhook_signature(header: str, body: bytes) -> bool:
    """Whether this exact body, at this time, was signed by the shared secret.

    Three things hold and failing any of them looks identical from outside: the digest matches an HMAC over the timestamp and the raw body, the timestamp is inside the tolerance window, and the signature has not been seen before within it.
    """

    secret = get_demo_webhook_secret()
    if not secret:
        return False

    parsed = _parse_signature_header(header)
    if parsed is None:
        return False
    timestamp, digest = parsed

    if abs(int(time.time()) - timestamp) > DEMO_WEBHOOK_TOLERANCE_SECONDS:
        return False

    expected = build_demo_webhook_signature(body=body, timestamp=timestamp)
    if not hmac.compare_digest(f"t={timestamp},v1={digest}", expected):
        return False

    # `add` writes only when the key is absent, so the check and the claim are
    # one operation, and it expires with the tolerance window: outside it the
    # timestamp check already refuses.
    return cache.add(f"payments:demo-webhook:{digest}", True, DEMO_WEBHOOK_TOLERANCE_SECONDS)


def get_demo_webhook_status_for_event_type(event_type: str) -> dict:
    now = timezone.now()
    if event_type == PaymentProviderEventType.CHECKOUT_SUCCEEDED:
        return {
            "checkout_status": CheckoutSessionStatus.SUCCEEDED,
            "transaction_status": PaymentTransactionStatus.SUCCEEDED,
            "failure_reason": "",
            "completed_at": now,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_FAILED:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Operator płatności odrzucił tę płatność.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Operator płatności anulował tę płatność.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Czas na zapłatę minął, zanim płatność została potwierdzona.",
            "completed_at": None,
            "processed_at": now,
        }
    raise PaymentCheckoutError("Nieobsługiwany typ zdarzenia demo operatora.")


def get_demo_provider_status_for_scenario(scenario: str) -> "CheckoutRegistration":
    now = timezone.now()
    if scenario == PaymentScenario.FAILURE:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Płatność testowa została odrzucona.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.PENDING:
        return {
            "checkout_status": CheckoutSessionStatus.PENDING,
            "transaction_status": PaymentTransactionStatus.CREATED,
            "failure_reason": "",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.REQUIRES_ACTION:
        return {
            "checkout_status": CheckoutSessionStatus.REQUIRES_ACTION,
            "transaction_status": PaymentTransactionStatus.REQUIRES_ACTION,
            "failure_reason": "Operator wymaga dodatkowego potwierdzenia płatności.",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Płatność została anulowana, zanim ją opłacono.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Czas na zapłatę minął, zanim płatność została potwierdzona.",
            "completed_at": None,
            "processed_at": now,
        }

    return {
        "checkout_status": CheckoutSessionStatus.SUCCEEDED,
        "transaction_status": PaymentTransactionStatus.SUCCEEDED,
        "failure_reason": "",
        "completed_at": now,
        "processed_at": now,
    }
