import hashlib
import hmac
import time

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
from .events import build_provider_event_id, record_provider_event
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutSession, PaymentTransaction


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
            "failure_reason": "Operator odrzucił płatność po utworzeniu checkoutu.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Checkout został anulowany po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Checkout wygasł po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    raise PaymentCheckoutError("Nieobsługiwany typ zdarzenia demo operatora.")


def get_latest_transaction_for_session(
    session: PaymentCheckoutSession,
) -> PaymentTransaction | None:
    return session.transactions.order_by("-created_at").first()


def update_latest_transaction_for_webhook(
    *,
    session: PaymentCheckoutSession,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=provider_status["transaction_status"],
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=provider_status["failure_reason"],
            processed_at=provider_status["processed_at"],
            metadata={
                "source": "demo_webhook",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )

    metadata = dict(payment_transaction.metadata or {})
    metadata["lastWebhookStatus"] = provider_status["transaction_status"]
    payment_transaction.status = provider_status["transaction_status"]
    payment_transaction.failure_reason = provider_status["failure_reason"]
    payment_transaction.processed_at = provider_status["processed_at"]
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


def update_latest_transaction_for_expired_checkout(
    *,
    session: PaymentCheckoutSession,
    expired_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=PaymentTransactionStatus.EXPIRED,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=session.failure_reason,
            processed_at=expired_at,
            metadata={
                "source": "checkout_expiration",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )

    metadata = dict(payment_transaction.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    payment_transaction.status = PaymentTransactionStatus.EXPIRED
    payment_transaction.failure_reason = session.failure_reason
    payment_transaction.processed_at = expired_at
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


def get_demo_provider_status_for_scenario(scenario: str) -> dict:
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
            "failure_reason": "Checkout został anulowany przed opłaceniem.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Sesja checkoutu wygasła przed opłaceniem.",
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


def create_transaction_for_session(
    session: PaymentCheckoutSession,
    *,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = PaymentTransaction.objects.create(
        checkout_session=session,
        provider=session.provider,
        provider_reference=f"{session.provider_reference}-TXN-1",
        status=provider_status["transaction_status"],
        amount=session.amount,
        provider_fee_amount=session.provider_fee_amount,
        currency=session.currency,
        failure_reason=provider_status["failure_reason"],
        processed_at=provider_status["processed_at"],
        metadata={
            "scenario": session.scenario,
            "sourceType": session.source_type,
            "sourceId": session.source_id,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        event_id=build_provider_event_id(
            provider_reference=payment_transaction.provider_reference,
            event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "status": payment_transaction.status,
            "amount": payment_transaction.amount,
            "providerFeeAmount": payment_transaction.provider_fee_amount,
            "currency": payment_transaction.currency,
            "failureReason": payment_transaction.failure_reason,
        },
    )
    return payment_transaction
