import logging
import uuid

from django.db import models, transaction
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event

from .choices import (
    CheckoutSessionStatus,
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
    PaymentSubscriptionStatus,
    PaymentTransactionStatus,
)
from .events import build_provider_event_id, record_provider_event
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentCheckoutSession,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)
from .money import calculate_proportional_amount
from .notifications import notify_payment_refund_failed, notify_payment_refund_succeeded
from .orders import get_order_status_for_checkout_status
from .providers import RefundIntent, UnknownPaymentProvider, get_provider_adapter
from .signals import payment_refund_succeeded

logger = logging.getLogger(EVENTS_LOGGER)

REFUND_MANUAL_RESOLUTION_TARGET_STATUSES = (
    PaymentRefundStatus.SUCCEEDED,
    PaymentRefundStatus.FAILED,
)


def _provider_order_id(session: PaymentCheckoutSession) -> int | None:
    """The operator's order id, read back from the checkout-succeeded event.

    The webhook stores it in the event payload; a refund needs it because the
    operator refunds against its own order id, not our reference. A manual
    resolution (QA-OPS-004) also records a CHECKOUT_SUCCEEDED event, but it
    never carries an orderId, so the newest event that actually has one wins
    over the newest event of the right type: otherwise a late-confirmed,
    genuinely paid session would lose the id it needs for its own refund.
    """
    events = PaymentProviderEvent.objects.filter(
        checkout_session=session,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    ).order_by("-created_at")
    for event in events:
        order_id = (event.payload or {}).get("orderId")
        if order_id is None:
            continue
        try:
            return int(order_id)
        except (TypeError, ValueError):
            continue
    return None


def _request_provider_refund(
    *, session: PaymentCheckoutSession, amount: int, reference: str
) -> None:
    """Ask the operator to move the money before we record that it moved.

    The demo adapter is a no-op; a real one calls its API and raises if the
    request is rejected, so a rejected refund never reaches the SUCCEEDED record
    below and never tells a payer money is coming that never left the operator.
    """
    adapter = get_provider_adapter(session.provider)
    adapter.refund(
        RefundIntent(
            provider_reference=session.provider_reference,
            order_id=_provider_order_id(session),
            amount=amount,
            currency=session.currency,
            reference=reference,
        )
    )


def get_refunded_amount_for_session(session: PaymentCheckoutSession) -> int:
    return (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status=PaymentRefundStatus.SUCCEEDED,
        ).aggregate(amount=models.Sum("amount"))["amount"]
        or 0
    )


def get_committed_refund_amount_for_session(session: PaymentCheckoutSession) -> int:
    """Money already back with the payer, plus money already asked for.

    QA-OPS-005: a refund now spends time PENDING before it is SUCCEEDED, so a
    second refund request must not be allowed to ask for more than is left
    once the first one settles. Counting only SUCCEEDED here would let two
    requests each pass the availability check while the first is still
    unconfirmed, and both later succeeding would ask the operator to return
    more money than it ever took. A refund that later resolves FAILED drops
    out of this sum on its own, freeing the amount for a new attempt.
    """
    return (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status__in=(PaymentRefundStatus.PENDING, PaymentRefundStatus.SUCCEEDED),
        ).aggregate(amount=models.Sum("amount"))["amount"]
        or 0
    )


def get_refundable_amount_for_session(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - get_committed_refund_amount_for_session(session))


def build_refund_provider_reference(session: PaymentCheckoutSession) -> str:
    refund_index = session.refunds.count() + 1
    return f"{session.provider_reference}-REFUND-{refund_index}"


def get_order_status_for_refund(*, session: PaymentCheckoutSession) -> str:
    refunded_amount = get_refunded_amount_for_session(session)
    if refunded_amount >= session.amount:
        return PaymentOrderStatus.REFUNDED
    if refunded_amount > 0:
        return PaymentOrderStatus.PARTIALLY_REFUNDED
    return get_order_status_for_checkout_status(session.status)


def update_order_status_after_refund(session: PaymentCheckoutSession) -> None:
    try:
        order = session.order
    except PaymentOrder.DoesNotExist:
        return

    order.status = get_order_status_for_refund(session=session)
    if order.status in (
        PaymentOrderStatus.REFUNDED,
        PaymentOrderStatus.PARTIALLY_REFUNDED,
    ):
        order.closed_at = timezone.now()
    order.save(update_fields=("status", "closed_at", "updated_at"))


def revoke_access_after_full_refund(session: PaymentCheckoutSession) -> None:
    if get_refunded_amount_for_session(session) < session.amount:
        return

    now = timezone.now()
    entitlements = session.entitlements.filter(status=PaymentEntitlementStatus.ACTIVE)
    for entitlement in entitlements:
        metadata = dict(entitlement.metadata or {})
        metadata["revokedBy"] = "payment_refund"
        metadata["revokedAt"] = now.isoformat()
        entitlement.status = PaymentEntitlementStatus.REVOKED
        entitlement.metadata = metadata
        entitlement.save(update_fields=("status", "metadata", "updated_at"))

    try:
        subscription = session.subscription
    except PaymentSubscription.DoesNotExist:
        subscription = None
    if subscription and subscription.status == PaymentSubscriptionStatus.ACTIVE:
        metadata = dict(subscription.metadata or {})
        metadata["cancelledBy"] = "payment_refund"
        metadata["cancelledAt"] = now.isoformat()
        subscription.status = PaymentSubscriptionStatus.CANCELLED
        subscription.cancel_at_period_end = False
        subscription.cancelled_at = now
        subscription.cancellation_reason = "Pełny zwrot płatności."
        subscription.metadata = metadata
        subscription.save(
            update_fields=(
                "status",
                "cancel_at_period_end",
                "cancelled_at",
                "cancellation_reason",
                "metadata",
                "updated_at",
            )
        )

    if session.access_granted:
        session.access_granted = False
        session.save(update_fields=("access_granted", "updated_at"))


@transaction.atomic
def create_refund_for_session(
    *,
    session: PaymentCheckoutSession,
    refund_type: str,
    amount: int | None = None,
    reason: str = "",
) -> PaymentRefund:
    if refund_type not in PaymentRefundType.values:
        raise PaymentCheckoutError("Podaj prawidłowy typ zwrotu.")

    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )
    if session.status != CheckoutSessionStatus.SUCCEEDED:
        raise PaymentCheckoutError("Zwrot można utworzyć tylko dla opłaconego checkoutu.")

    refundable_amount = get_refundable_amount_for_session(session)
    refund_amount = refundable_amount if amount is None else int(amount)
    if refund_amount <= 0:
        raise PaymentCheckoutError("Kwota zwrotu musi być większa od zera.")
    if refund_amount > refundable_amount:
        raise PaymentCheckoutError("Kwota zwrotu przekracza dostępną kwotę płatności.")

    # Move the money on the operator's side first. The demo no-ops; a real
    # operator that rejects the request raises here, before any SUCCEEDED record
    # exists, so the refund is never recorded as done when it is not.
    _request_provider_refund(
        session=session,
        amount=refund_amount,
        reference=build_refund_provider_reference(session),
    )

    transaction_obj = session.transactions.filter(
        status=PaymentTransactionStatus.SUCCEEDED,
    ).first()
    # ADR D5: a late cancellation keeps the whole commission, the
    # intermediation service was already delivered at enrollment. The other
    # two cases correct it in the same proportion as the refund, same as
    # before this distinction existed.
    refunded_platform_fee_amount = (
        0
        if refund_type == PaymentRefundType.LATE_CANCELLATION
        else calculate_proportional_amount(
            base_amount=session.platform_fee_amount,
            amount=refund_amount,
            total_amount=session.amount,
        )
    )
    refunded_provider_fee_amount = calculate_proportional_amount(
        base_amount=session.provider_fee_amount,
        amount=refund_amount,
        total_amount=session.amount,
    )
    refunded_seller_amount = refund_amount - refunded_platform_fee_amount
    # QA-OPS-005: the operator accepting a refund request is not settlement.
    # The refund starts PENDING and only apply_refund_verdict below is allowed
    # to move it to SUCCEEDED or FAILED, once the operator actually confirms.
    refund = PaymentRefund.objects.create(
        checkout_session=session,
        order=getattr(session, "order", None),
        transaction=transaction_obj,
        seller_account=session.seller_account,
        provider=session.provider,
        provider_reference=build_refund_provider_reference(session),
        status=PaymentRefundStatus.PENDING,
        refund_type=refund_type,
        amount=refund_amount,
        platform_fee_amount=refunded_platform_fee_amount,
        provider_fee_amount=refunded_provider_fee_amount,
        seller_amount=refunded_seller_amount,
        currency=session.currency,
        reason=reason.strip()[:255],
        metadata={
            "checkoutSessionUuid": str(session.uuid),
            "providerReference": session.provider_reference,
            "fullRefund": refund_amount == session.amount,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.REFUND_CREATED,
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=PaymentProviderEventType.REFUND_CREATED,
        ),
        checkout_session=session,
        payment_transaction=transaction_obj,
        refund=refund,
        payload={
            "refundUuid": str(refund.uuid),
            "status": refund.status,
            "refundType": refund.refund_type,
            "amount": refund.amount,
            "currency": refund.currency,
            "reason": refund.reason,
        },
    )
    return refund


@transaction.atomic
def apply_refund_verdict(
    *,
    refund: PaymentRefund,
    verdict: str,
    source: str,
    actor=None,
    note: str = "",
) -> PaymentRefund:
    """The one place that ever writes SUCCEEDED or FAILED onto a refund.

    Called only from the reconciliation poll and from manual admin resolution
    (QA-OPS-005), never from refund creation. Mirrors settle_checkout_event's
    terminal-status guard (checkout_lifecycle/settlement.py): a refund already
    at a terminal status is not moved again by a same verdict (idempotent
    replay, e.g. two overlapping poll ticks) and never overwritten by a
    conflicting one (money already moved must not flip to FAILED after
    SUCCEEDED, or the reverse).
    """

    refund = PaymentRefund.objects.select_for_update(of=("self",)).get(pk=refund.pk)
    if refund.status in (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.FAILED):
        if refund.status != verdict:
            log_event(
                logger,
                "refund_reconciliation.verdict_conflict",
                level=logging.WARNING,
                refund_uuid=str(refund.uuid),
                current_status=refund.status,
                incoming_verdict=verdict,
                source=source,
            )
        return refund

    now = timezone.now()
    refund.status = verdict
    refund.processed_at = now
    metadata = dict(refund.metadata or {})
    confirmed_by = {"source": source, "confirmedAt": now.isoformat()}
    if actor is not None:
        confirmed_by["actorId"] = actor.id
        confirmed_by["actorEmail"] = actor.email
    if note:
        confirmed_by["note"] = note.strip()[:255]
    metadata["confirmedBy"] = confirmed_by
    refund.metadata = metadata
    refund.save(update_fields=("status", "processed_at", "metadata", "updated_at"))

    record_provider_event(
        event_type=(
            PaymentProviderEventType.REFUND_SUCCEEDED
            if verdict == PaymentRefundStatus.SUCCEEDED
            else PaymentProviderEventType.REFUND_FAILED
        ),
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=f"{verdict}:{uuid.uuid4().hex[:8]}",
        ),
        checkout_session=refund.checkout_session,
        refund=refund,
        payload={"refundUuid": str(refund.uuid), "verdict": verdict, "source": source},
    )

    if verdict == PaymentRefundStatus.SUCCEEDED:
        update_order_status_after_refund(refund.checkout_session)
        revoke_access_after_full_refund(refund.checkout_session)
        payment_refund_succeeded.send(
            sender=PaymentRefund,
            session=refund.checkout_session,
            refund=refund,
        )
        notify_payment_refund_succeeded(refund)
    else:
        notify_payment_refund_failed(refund)
    return refund


@transaction.atomic
def manually_resolve_refund(
    *,
    refund: PaymentRefund,
    target_status: str,
    reason: str,
    actor,
) -> PaymentRefund:
    """The refund-side twin of manually_resolve_checkout_session.

    A refund that never gets a webhook (no sandbox account today, see D2 of the
    QA-OPS-005 spec) still needs a way out of PENDING, so this is a permanent
    operational door, not a stopgap for the missing Przelewy24 integration.
    """

    normalized_reason = reason.strip()
    if target_status not in REFUND_MANUAL_RESOLUTION_TARGET_STATUSES:
        raise PaymentCheckoutError("Nieobsługiwany docelowy status zwrotu.")
    if len(normalized_reason) < 5:
        raise PaymentCheckoutError("Podaj powód ręcznego rozstrzygnięcia zwrotu.")

    refund = PaymentRefund.objects.select_for_update(of=("self",)).get(pk=refund.pk)
    if refund.status in (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.FAILED):
        raise PaymentCheckoutError("Zwrot ma już status końcowy.")

    return apply_refund_verdict(
        refund=refund,
        verdict=target_status,
        source="manual_admin",
        actor=actor,
        note=normalized_reason,
    )


def reconcile_pending_refund(*, refund: PaymentRefund) -> PaymentRefund:
    """Ask the operator about one PENDING refund and apply what it says.

    Raises whatever the adapter raises (PaymentCheckoutError for a provider
    that cannot answer yet, UnknownPaymentProvider for one with no adapter at
    all) so the caller can decide whether that failure should stop the batch
    behind it.
    """

    adapter = get_provider_adapter(refund.provider)
    intent = RefundIntent(
        provider_reference=refund.checkout_session.provider_reference,
        order_id=_provider_order_id(refund.checkout_session),
        amount=refund.amount,
        currency=refund.currency,
        reference=refund.provider_reference,
    )
    result = adapter.check_refund_status(intent)
    verdict = result["status"]
    if verdict not in (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.FAILED):
        return refund
    return apply_refund_verdict(refund=refund, verdict=verdict, source="poll_reconciliation")


def reconcile_pending_refunds(*, batch_size: int = 100) -> int:
    """RT-01 poll: settle every PENDING refund the operator now has an answer for.

    One provider not being ready yet (Przelewy24, see providers/przelewy24.py)
    must not block the demo refunds behind it in the same batch, so a failure
    is logged and the loop moves on, the same discipline
    expire_stale_checkout_sessions already applies to its own batch.
    """

    refund_ids = list(
        PaymentRefund.objects.filter(status=PaymentRefundStatus.PENDING)
        .order_by("created_at", "id")
        .values_list("id", flat=True)[:batch_size]
    )

    reconciled_count = 0
    for refund_id in refund_ids:
        refund = PaymentRefund.objects.select_related("checkout_session").get(pk=refund_id)
        try:
            updated_refund = reconcile_pending_refund(refund=refund)
        except (PaymentCheckoutError, UnknownPaymentProvider, KeyError, TypeError) as error:
            # A malformed adapter answer (KeyError/TypeError on result["status"])
            # gets the same treatment as a provider that cannot answer yet: one
            # bad refund must not abort the whole batch behind it.
            log_event(
                logger,
                "refund_reconciliation.provider_not_ready",
                level=logging.WARNING,
                provider=refund.provider,
                refund_uuid=str(refund.uuid),
                error=str(error),
            )
            continue
        if updated_refund.status != PaymentRefundStatus.PENDING:
            reconciled_count += 1
    return reconciled_count
