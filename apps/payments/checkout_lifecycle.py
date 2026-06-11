import uuid

from django.db import transaction
from django.utils import timezone

from .billing_documents import issue_demo_billing_document_for_session
from .choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from .demo_provider import (
    get_demo_webhook_status_for_event_type,
    get_latest_transaction_for_session,
    update_latest_transaction_for_expired_checkout,
    update_latest_transaction_for_webhook,
)
from .entitlements import grant_entitlements_for_session
from .events import record_provider_event
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutSession, PaymentProviderEvent, PaymentTransaction
from .notifications import notify_checkout_terminal_status
from .orders import ensure_order_for_session
from .promotions import cancel_promotion_redemptions_for_session
from .statuses import is_expirable_checkout_status, is_terminal_checkout_status


MANUAL_CHECKOUT_STATUS_EVENT_TYPES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentProviderEventType.CHECKOUT_FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentProviderEventType.CHECKOUT_CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentProviderEventType.CHECKOUT_EXPIRED,
}

MANUAL_CHECKOUT_TRANSACTION_STATUSES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentTransactionStatus.SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentTransactionStatus.FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentTransactionStatus.CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentTransactionStatus.EXPIRED,
}


def get_manual_checkout_failure_reason(*, target_status: str, reason: str) -> str:
    if target_status == CheckoutSessionStatus.SUCCEEDED:
        return ""
    return reason.strip()[:255]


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
    failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=reason,
    )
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


@transaction.atomic
def expire_checkout_session(
    *,
    session: PaymentCheckoutSession,
    expired_at=None,
    reason: str = "",
) -> PaymentCheckoutSession:
    expired_at = expired_at or timezone.now()
    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )

    if is_terminal_checkout_status(session.status):
        return session
    if not is_expirable_checkout_status(session.status):
        return session
    if session.expires_at and session.expires_at > expired_at:
        return session

    failure_reason = (
        reason.strip()[:255]
        or "Sesja checkoutu wygasła przed potwierdzeniem płatności."
    )
    metadata = dict(session.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    previous_status = session.status

    session.status = CheckoutSessionStatus.EXPIRED
    session.failure_reason = failure_reason
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_expired_checkout(
        session=session,
        expired_at=expired_at,
    )
    order = ensure_order_for_session(session)
    cancel_promotion_redemptions_for_session(
        session=session,
        reason=session.failure_reason,
    )
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_EXPIRED,
        event_id=f"{session.provider_reference}:CHECKOUT_EXPIRED:auto-expire",
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "expiredAt": expired_at.isoformat(),
            "expiresAt": session.expires_at.isoformat() if session.expires_at else None,
            "reason": session.failure_reason,
        },
    )
    notify_checkout_terminal_status(session)
    return session


def expire_stale_checkout_sessions(*, now=None, batch_size: int = 100) -> int:
    current_time = now or timezone.now()
    session_ids = list(
        PaymentCheckoutSession.objects.filter(
            status__in=(
                CheckoutSessionStatus.PENDING,
                CheckoutSessionStatus.REQUIRES_ACTION,
            ),
            expires_at__isnull=False,
            expires_at__lte=current_time,
        )
        .order_by("expires_at", "id")
        .values_list("id", flat=True)[:batch_size]
    )

    expired_count = 0
    for session_id in session_ids:
        session = PaymentCheckoutSession.objects.get(pk=session_id)
        previous_status = session.status
        expire_checkout_session(session=session, expired_at=current_time)
        session.refresh_from_db()
        if previous_status != session.status and session.status == CheckoutSessionStatus.EXPIRED:
            expired_count += 1
    return expired_count


@transaction.atomic
def process_demo_checkout_webhook_event(
    *,
    event_id: str,
    event_type: str,
    provider_reference: str,
    payload: dict | None = None,
) -> PaymentProviderEvent:
    normalized_event_id = str(event_id or "").strip()[:160]
    normalized_provider_reference = str(provider_reference or "").strip()
    if not normalized_event_id:
        raise PaymentCheckoutError("Brakuje identyfikatora zdarzenia operatora.")
    if not normalized_provider_reference:
        raise PaymentCheckoutError("Brakuje identyfikatora checkoutu operatora.")

    existing_event = PaymentProviderEvent.objects.filter(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
    ).first()
    if existing_event and existing_event.status == PaymentProviderEventStatus.PROCESSED:
        return existing_event

    try:
        session = PaymentCheckoutSession.objects.select_related(
            "product",
            "price",
            "seller_account",
        ).get(
            provider=PaymentProvider.DEMO,
            provider_reference=normalized_provider_reference,
        )
    except PaymentCheckoutSession.DoesNotExist as exc:
        raise PaymentCheckoutError("Checkout operatora nie istnieje.") from exc

    provider_status = get_demo_webhook_status_for_event_type(event_type)
    event_payload = {
        "providerReference": normalized_provider_reference,
        "targetCheckoutStatus": provider_status["checkout_status"],
        **(payload or {}),
    }
    event, _created = PaymentProviderEvent.objects.update_or_create(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
        defaults={
            "event_type": event_type,
            "status": PaymentProviderEventStatus.PENDING,
            "checkout_session": session,
            "transaction": None,
            "refund": None,
            "processed_at": None,
            "payload": event_payload,
            "error": "",
        },
    )

    if is_terminal_checkout_status(session.status):
        if session.status == provider_status["checkout_status"]:
            event.status = PaymentProviderEventStatus.PROCESSED
            event.processed_at = timezone.now()
            event.error = ""
        else:
            event.status = PaymentProviderEventStatus.SKIPPED
            event.error = "Checkout ma już inny terminalny status."
        event.save(update_fields=("status", "processed_at", "error", "updated_at"))
        return event

    session.status = provider_status["checkout_status"]
    session.failure_reason = provider_status["failure_reason"]
    session.completed_at = provider_status["completed_at"]
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "updated_at",
        )
    )
    payment_transaction = update_latest_transaction_for_webhook(
        session=session,
        provider_status=provider_status,
    )
    ensure_order_for_session(session)

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or session.status,
        )
    notify_checkout_terminal_status(session)

    event.transaction = payment_transaction
    event.status = PaymentProviderEventStatus.PROCESSED
    event.processed_at = timezone.now()
    event.error = ""
    event.save(
        update_fields=(
            "transaction",
            "status",
            "processed_at",
            "error",
            "updated_at",
        )
    )
    return event


@transaction.atomic
def manually_resolve_checkout_session(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
) -> PaymentCheckoutSession:
    normalized_reason = reason.strip()
    if target_status not in MANUAL_CHECKOUT_STATUS_EVENT_TYPES:
        raise PaymentCheckoutError("Nieobsługiwany docelowy status checkoutu.")
    if len(normalized_reason) < 5:
        raise PaymentCheckoutError("Podaj powód ręcznej zmiany statusu płatności.")

    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )
    if is_terminal_checkout_status(session.status):
        raise PaymentCheckoutError("Checkout ma już status końcowy.")

    resolved_at = timezone.now()
    previous_status = session.status
    metadata = dict(session.metadata or {})
    metadata["manualResolution"] = {
        "previousStatus": previous_status,
        "targetStatus": target_status,
        "reason": normalized_reason,
        "resolvedAt": resolved_at.isoformat(),
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
    }

    session.status = target_status
    session.failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=normalized_reason,
    )
    session.completed_at = resolved_at if target_status == CheckoutSessionStatus.SUCCEEDED else None
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_manual_checkout_resolution(
        session=session,
        target_status=target_status,
        reason=normalized_reason,
        actor=actor,
        processed_at=resolved_at,
    )
    order = ensure_order_for_session(session)

    if target_status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    else:
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or normalized_reason,
        )

    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status],
        event_id=(
            f"MANUAL:{session.uuid}:{MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status]}:"
            f"{uuid.uuid4().hex[:12]}"
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "reason": normalized_reason,
            "resolvedAt": resolved_at.isoformat(),
            "resolvedById": actor.id,
            "resolvedByEmail": actor.email,
        },
    )
    notify_checkout_terminal_status(session)
    return session
