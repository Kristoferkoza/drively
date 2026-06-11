from django.utils import timezone

from .choices import PaymentProvider, PaymentProviderEventStatus
from .models import (
    PaymentCheckoutSession,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentTransaction,
)


def build_provider_event_id(*, provider_reference: str, event_type: str) -> str:
    return f"{provider_reference}:{event_type}"


def record_provider_event(
    *,
    event_type: str,
    event_id: str,
    checkout_session: PaymentCheckoutSession | None = None,
    payment_transaction: PaymentTransaction | None = None,
    refund: PaymentRefund | None = None,
    provider: str | None = None,
    payload: dict | None = None,
    status: str = PaymentProviderEventStatus.PROCESSED,
    error: str = "",
) -> PaymentProviderEvent:
    if provider is None:
        provider = (
            checkout_session.provider
            if checkout_session is not None
            else payment_transaction.provider
            if payment_transaction is not None
            else refund.provider
            if refund is not None
            else PaymentProvider.DEMO
        )
    event, _created = PaymentProviderEvent.objects.update_or_create(
        event_id=event_id,
        defaults={
            "provider": provider,
            "event_type": event_type,
            "status": status,
            "checkout_session": checkout_session,
            "transaction": payment_transaction,
            "refund": refund,
            "processed_at": (
                timezone.now()
                if status == PaymentProviderEventStatus.PROCESSED
                else None
            ),
            "payload": payload or {},
            "error": error,
        },
    )
    return event
