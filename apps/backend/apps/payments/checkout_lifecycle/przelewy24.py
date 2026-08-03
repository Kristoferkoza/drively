"""What to do with a Przelewy24 notification once we believe who sent it.

The signature is checked at the view, because a message we cannot attribute is
not worth a database round trip. Everything below assumes attribution and then
refuses to trust the content anyway: the operator is asked, over its own API,
whether the money is really there. A notification is a nudge, not a receipt.
"""

import logging

from django.db import transaction
from django.utils import timezone

from apps.common.observability import log_event

from ..choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentTransactionStatus,
)
from ..demo_provider import update_latest_transaction_for_webhook
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession, PaymentProviderEvent
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..providers.przelewy24 import Przelewy24Adapter
from ..statuses import is_terminal_checkout_status
from .finalization import apply_terminal_checkout_effects

logger = logging.getLogger("drively.events")

CONFIRMED_STATUS = {
    "checkout_status": CheckoutSessionStatus.SUCCEEDED,
    "transaction_status": PaymentTransactionStatus.SUCCEEDED,
    "failure_reason": "",
}

REJECTED_STATUS = {
    "checkout_status": CheckoutSessionStatus.FAILED,
    "transaction_status": PaymentTransactionStatus.FAILED,
    "failure_reason": "Operator nie potwierdził płatności przy weryfikacji.",
}


def build_notification_event_id(*, session_id: str, order_id) -> str:
    """One notification, one identity, derived from what the operator sent.

    Przelewy24 does not hand out an event id, so it is built from the pair that
    identifies the payment. A resent notification lands on the same row and the
    second attempt is a no-op rather than a second charge in our books.
    """

    return f"PRZELEWY24-{session_id}-{order_id}"[:160]


@transaction.atomic
def process_przelewy24_notification(payload: dict) -> PaymentProviderEvent:
    session_id = str(payload.get("sessionId") or "").strip()
    order_id = payload.get("orderId")
    if not session_id:
        raise PaymentCheckoutError("Brakuje identyfikatora checkoutu operatora.")
    if order_id is None:
        raise PaymentCheckoutError("Brakuje identyfikatora zamówienia operatora.")

    event_id = build_notification_event_id(session_id=session_id, order_id=order_id)
    existing_event = PaymentProviderEvent.objects.filter(
        provider=PaymentProvider.PRZELEWY24,
        event_id=event_id,
    ).first()
    if existing_event and existing_event.status == PaymentProviderEventStatus.PROCESSED:
        return existing_event

    try:
        session = (
            PaymentCheckoutSession.objects.select_for_update(of=("self",))
            .select_related("product", "price", "seller_account")
            .get(provider=PaymentProvider.PRZELEWY24, provider_reference=session_id)
        )
    except PaymentCheckoutSession.DoesNotExist as exc:
        raise PaymentCheckoutError("Checkout operatora nie istnieje.") from exc

    # The amount is read from our own session, never from the message. A payer
    # who edits the notification to a smaller amount must not be able to make the
    # verification agree with them.
    confirmed = Przelewy24Adapter().confirm_payment(
        session_id=session_id,
        order_id=order_id,
        amount=session.amount,
        currency=session.currency,
    )
    # The counter that matters most on this path: how often the operator
    # disagreed with a notification that carried a valid signature.
    log_event(
        logger,
        "provider_event.verified" if confirmed else "provider_event.unconfirmed",
        provider=PaymentProvider.PRZELEWY24,
        provider_reference=session_id,
        order_id=order_id,
        amount=session.amount,
    )
    provider_status = dict(CONFIRMED_STATUS if confirmed else REJECTED_STATUS)
    now = timezone.now()
    provider_status["completed_at"] = now if confirmed else None
    provider_status["processed_at"] = now

    event, _created = PaymentProviderEvent.objects.update_or_create(
        provider=PaymentProvider.PRZELEWY24,
        event_id=event_id,
        defaults={
            "event_type": (
                PaymentProviderEventType.CHECKOUT_SUCCEEDED
                if confirmed
                else PaymentProviderEventType.CHECKOUT_FAILED
            ),
            "status": PaymentProviderEventStatus.PENDING,
            "checkout_session": session,
            "transaction": None,
            "refund": None,
            "processed_at": None,
            "payload": {
                "providerReference": session_id,
                "orderId": order_id,
                "verified": confirmed,
                "targetCheckoutStatus": provider_status["checkout_status"],
            },
            "error": "",
        },
    )

    if is_terminal_checkout_status(session.status):
        if session.status == provider_status["checkout_status"]:
            event.status = PaymentProviderEventStatus.PROCESSED
            event.processed_at = timezone.now()
        else:
            event.status = PaymentProviderEventStatus.SKIPPED
            event.error = "Checkout ma już inny terminalny status."
        event.save(update_fields=("status", "processed_at", "error", "updated_at"))
        return event

    session.status = provider_status["checkout_status"]
    session.failure_reason = provider_status["failure_reason"]
    session.completed_at = provider_status["completed_at"]
    session.save(update_fields=("status", "failure_reason", "completed_at", "updated_at"))

    payment_transaction = update_latest_transaction_for_webhook(
        session=session,
        provider_status=provider_status,
    )
    ensure_order_for_session(session)
    apply_terminal_checkout_effects(
        session,
        cancellation_reason=session.failure_reason or session.status,
    )
    notify_checkout_terminal_status(session)

    event.transaction = payment_transaction
    event.status = PaymentProviderEventStatus.PROCESSED
    event.processed_at = timezone.now()
    event.error = ""
    event.save(update_fields=("transaction", "status", "processed_at", "error", "updated_at"))
    return event
