from django.db import transaction
from django.utils import timezone

from ..billing_documents import issue_demo_billing_document_for_session
from ..choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
)
from ..demo_provider import (
    get_demo_webhook_status_for_event_type,
    update_latest_transaction_for_webhook,
)
from ..entitlements import grant_entitlements_for_session
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession, PaymentProviderEvent
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..promotions import cancel_promotion_redemptions_for_session
from ..statuses import is_terminal_checkout_status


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
        session = (
            PaymentCheckoutSession.objects.select_for_update(of=("self",))
            .select_related(
                "product",
                "price",
                "seller_account",
            )
            .get(
                provider=PaymentProvider.DEMO,
                provider_reference=normalized_provider_reference,
            )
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
