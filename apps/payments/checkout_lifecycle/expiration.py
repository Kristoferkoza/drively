from django.db import transaction
from django.utils import timezone

from ..choices import CheckoutSessionStatus, PaymentProviderEventType
from ..demo_provider import update_latest_transaction_for_expired_checkout
from ..events import record_provider_event
from ..models import PaymentCheckoutSession
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..promotions import cancel_promotion_redemptions_for_session
from ..statuses import is_expirable_checkout_status, is_terminal_checkout_status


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
