import uuid

from django.db import transaction
from django.utils import timezone

from ..choices import CheckoutSessionStatus, PaymentProvider, PaymentProviderEventType
from ..events import record_provider_event
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..promotions import reinstate_promotion_redemptions_for_session
from ..statuses import is_terminal_checkout_status
from .finalization import apply_terminal_checkout_effects
from .transactions import (
    get_manual_checkout_failure_reason,
    update_latest_transaction_for_manual_checkout_resolution,
)

MANUAL_CHECKOUT_STATUS_EVENT_TYPES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentProviderEventType.CHECKOUT_FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentProviderEventType.CHECKOUT_CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentProviderEventType.CHECKOUT_EXPIRED,
}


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
    late_operator_confirmation = (
        session.status == CheckoutSessionStatus.EXPIRED
        and target_status == CheckoutSessionStatus.SUCCEEDED
    )
    if is_terminal_checkout_status(session.status):
        # QA-OPS-004: our own 30-minute clock can close a session before a
        # transfer-settled provider confirms it, especially for payment
        # methods that clear in hours rather than seconds. That is a race
        # with our own timer, not a genuine terminal state, so it is the one
        # transition out of a terminal status this tool allows. Every other
        # terminal status was reached by a real negative signal (the
        # operator said failed, we cancelled) and stays untouchable.
        if not late_operator_confirmation:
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

    if late_operator_confirmation:
        reinstate_promotion_redemptions_for_session(session)

    apply_terminal_checkout_effects(
        session,
        cancellation_reason=session.failure_reason or normalized_reason,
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
