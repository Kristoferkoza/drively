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
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)
from .money import refund_fee_split
from .orders import get_order_status_for_checkout_status
from .providers import RefundIntent, get_provider_adapter


def _provider_order_id(session: PaymentCheckoutSession) -> int | None:
    """The operator's order id, read back from the checkout-succeeded event.

    The operator refunds against its own order id, and a manual resolution records an event without one, so the newest event that carries an id wins over the newest event of the right type.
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


def build_refund_intent(
    *, session: PaymentCheckoutSession, amount: int, currency: str, reference: str
) -> RefundIntent:
    return RefundIntent(
        provider_reference=session.provider_reference,
        order_id=_provider_order_id(session),
        amount=amount,
        currency=currency,
        reference=reference,
    )


def _request_provider_refund(
    *, session: PaymentCheckoutSession, amount: int, reference: str
) -> None:
    """Ask the operator to move the money before we record that it moved.

    A real adapter raises when the request is rejected, so a refused refund never becomes a record telling a payer money is coming.
    """
    adapter = get_provider_adapter(session.provider)
    adapter.refund(
        build_refund_intent(
            session=session, amount=amount, currency=session.currency, reference=reference
        )
    )


# Counted against a refund still PENDING too, or two requests together ask for more than was paid.
COMMITTED_REFUND_STATUSES = (PaymentRefundStatus.PENDING, PaymentRefundStatus.SUCCEEDED)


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

    A refund spends time PENDING, so counting only SUCCEEDED would let two requests pass the availability check and together ask the operator for more than it took; a FAILED one drops out on its own.
    """
    return (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status__in=COMMITTED_REFUND_STATUSES,
        ).aggregate(amount=models.Sum("amount"))["amount"]
        or 0
    )


def get_refundable_amount_for_session(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - get_committed_refund_amount_for_session(session))


def _sum_loaded_refunds(session: PaymentCheckoutSession, statuses) -> int:
    # A list prefetches the refunds; the queries above stay for the paths that write under a lock.
    return sum(refund.amount for refund in session.refunds.all() if refund.status in statuses)


def get_loaded_refunded_amount(session: PaymentCheckoutSession) -> int:
    return _sum_loaded_refunds(session, (PaymentRefundStatus.SUCCEEDED,))


def get_loaded_refundable_amount(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - _sum_loaded_refunds(session, COMMITTED_REFUND_STATUSES))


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
    # A promotion bonus reaches this payment only through its redemption, yet was bought
    # with it; the payer's own only, so a redemption relinked in the admin reaches no one else.
    bonuses = session.promotion_redemptions.exclude(bonus_entitlement=None).values(
        "bonus_entitlement"
    )
    entitlements = PaymentEntitlement.objects.filter(
        models.Q(checkout_session=session) | models.Q(pk__in=bonuses, user=session.user),
        status=PaymentEntitlementStatus.ACTIVE,
    )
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
    refunded_platform_fee_amount, refunded_provider_fee_amount, refunded_seller_amount = (
        refund_fee_split(session=session, amount=refund_amount, refund_type=refund_type)
    )
    # the operator accepting a refund request is not settlement.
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
