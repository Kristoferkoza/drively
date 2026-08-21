from django.db import models, transaction
from django.utils import timezone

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
from .notifications import notify_payment_refund_succeeded
from .orders import get_order_status_for_checkout_status
from .providers import RefundIntent, get_provider_adapter
from .signals import payment_refund_succeeded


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


def get_refundable_amount_for_session(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - get_refunded_amount_for_session(session))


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
    refund = PaymentRefund.objects.create(
        checkout_session=session,
        order=getattr(session, "order", None),
        transaction=transaction_obj,
        seller_account=session.seller_account,
        provider=session.provider,
        provider_reference=build_refund_provider_reference(session),
        status=PaymentRefundStatus.SUCCEEDED,
        refund_type=refund_type,
        amount=refund_amount,
        platform_fee_amount=refunded_platform_fee_amount,
        provider_fee_amount=refunded_provider_fee_amount,
        seller_amount=refunded_seller_amount,
        currency=session.currency,
        reason=reason.strip()[:255],
        processed_at=timezone.now(),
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
    record_provider_event(
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        ),
        checkout_session=session,
        payment_transaction=transaction_obj,
        refund=refund,
        payload={
            "refundUuid": str(refund.uuid),
            "platformFeeAmount": refund.platform_fee_amount,
            "providerFeeAmount": refund.provider_fee_amount,
            "sellerAmount": refund.seller_amount,
        },
    )
    update_order_status_after_refund(session)
    revoke_access_after_full_refund(session)
    payment_refund_succeeded.send(sender=PaymentRefund, session=session, refund=refund)
    notify_payment_refund_succeeded(refund)
    return refund
