from collections.abc import Mapping
from typing import Any

from ..choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from ..events import build_provider_event_id, record_provider_event
from ..models import PaymentCheckoutSession, PaymentTransaction

MANUAL_CHECKOUT_TRANSACTION_STATUSES: dict[str, str] = {
    CheckoutSessionStatus.SUCCEEDED: PaymentTransactionStatus.SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentTransactionStatus.FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentTransactionStatus.CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentTransactionStatus.EXPIRED,
}


# What the payer reads after a manual resolution. The operator's reason is an internal note
# that stays in the metadata and the provider event, never on the payer's screen.
MANUAL_CHECKOUT_FAILURE_MESSAGES: dict[str, str] = {
    CheckoutSessionStatus.SUCCEEDED: "",
    CheckoutSessionStatus.FAILED: (
        "Płatność się nie powiodła. Jeśli pieniądze zeszły z konta, skontaktuj się z obsługą."
    ),
    CheckoutSessionStatus.CANCELLED: "Płatność została anulowana przez obsługę.",
    CheckoutSessionStatus.EXPIRED: "Płatność wygasła bez potwierdzenia od operatora płatności.",
}


def get_manual_checkout_failure_reason(*, target_status: str) -> str:
    return MANUAL_CHECKOUT_FAILURE_MESSAGES[target_status]


def update_latest_transaction_for_manual_checkout_resolution(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
    processed_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    transaction_status = MANUAL_CHECKOUT_TRANSACTION_STATUSES[target_status]
    failure_reason = get_manual_checkout_failure_reason(target_status=target_status)
    metadata = {
        "source": "manual_admin_resolution",
        "targetCheckoutStatus": target_status,
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
        "resolvedAt": processed_at.isoformat(),
        "reason": reason.strip(),
    }

    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=PaymentProvider.MANUAL,
            provider_reference=f"MANUAL-{session.uuid}-TXN",
            status=transaction_status,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=failure_reason,
            processed_at=processed_at,
            metadata=metadata,
        )

    metadata = {**dict(payment_transaction.metadata or {}), **metadata}
    payment_transaction.status = transaction_status
    payment_transaction.failure_reason = failure_reason
    payment_transaction.processed_at = processed_at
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


def _create_session_transaction(
    session: PaymentCheckoutSession, *, status, failure_reason, processed_at, metadata
) -> PaymentTransaction:
    return PaymentTransaction.objects.create(
        checkout_session=session,
        provider=session.provider,
        provider_reference=f"{session.provider_reference}-TXN-1",
        status=status,
        amount=session.amount,
        provider_fee_amount=session.provider_fee_amount,
        currency=session.currency,
        failure_reason=failure_reason,
        processed_at=processed_at,
        metadata={**metadata, "sourceType": session.source_type, "sourceId": session.source_id},
    )


def get_latest_transaction_for_session(
    session: PaymentCheckoutSession,
) -> PaymentTransaction | None:
    return session.transactions.order_by("-created_at").first()


def update_latest_transaction_for_webhook(
    *,
    session: PaymentCheckoutSession,
    provider_status: Mapping[str, Any],
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        return _create_session_transaction(
            session,
            status=provider_status["transaction_status"],
            failure_reason=provider_status["failure_reason"],
            processed_at=provider_status["processed_at"],
            metadata={"source": "demo_webhook"},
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
        return _create_session_transaction(
            session,
            status=PaymentTransactionStatus.EXPIRED,
            failure_reason=session.failure_reason,
            processed_at=expired_at,
            metadata={"source": "checkout_expiration"},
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


def create_transaction_for_session(
    session: PaymentCheckoutSession,
    *,
    provider_status: Mapping[str, Any],
) -> PaymentTransaction:
    payment_transaction = _create_session_transaction(
        session,
        status=provider_status["transaction_status"],
        failure_reason=provider_status["failure_reason"],
        processed_at=provider_status["processed_at"],
        metadata={"scenario": session.scenario},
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
