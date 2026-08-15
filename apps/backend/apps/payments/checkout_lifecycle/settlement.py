"""What a provider event does to a checkout, once its payload is understood.

Everything above this point is provider-specific: parsing the payload, checking
a signature, deciding whether the operator says confirmed or rejected. From here
down the two providers were doing the same thing in two copies, and the copies
had already drifted: the demo path cleared `event.error` when an event settled
as processed and the Przelewy24 path did not, so a Przelewy24 event that had
failed once kept its old error text after a successful reprocessing.
"""

from django.utils import timezone

from ..choices import PaymentProviderEventStatus
from ..demo_provider import update_latest_transaction_for_webhook
from ..models import PaymentProviderEvent
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..statuses import is_terminal_checkout_status
from .finalization import apply_terminal_checkout_effects


def settle_checkout_event(
    *,
    event: PaymentProviderEvent,
    session,
    provider_status: dict,
) -> PaymentProviderEvent:
    """Apply the operator's verdict to the checkout, or record why it was not.

    A checkout that already sits in a terminal status is not moved: the same
    verdict arriving twice is processed, a different one is skipped. The webhook
    remains the only thing that confirms a payment.
    """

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
