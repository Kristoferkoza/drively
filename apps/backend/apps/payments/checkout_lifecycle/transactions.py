from ..choices import CheckoutSessionStatus, PaymentProvider, PaymentTransactionStatus
from ..demo_provider import get_latest_transaction_for_session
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
