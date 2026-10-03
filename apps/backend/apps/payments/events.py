import uuid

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
            else (
                payment_transaction.provider
                if payment_transaction is not None
                else refund.provider if refund is not None else PaymentProvider.DEMO
            )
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
                timezone.now() if status == PaymentProviderEventStatus.PROCESSED else None
            ),
            "payload": payload or {},
            "error": error,
        },
    )
    return event


def _jsonable(value):
    if value is None or isinstance(value, (str, int, float, bool, dict, list)):
        return value
    return str(getattr(value, "uuid", value))


def field_changes(*, before: dict, after: dict) -> dict:
    """The fields whose value moved, each as before and after, ready for an event payload."""
    return {
        field: {"before": _jsonable(before.get(field)), "after": _jsonable(value)}
        for field, value in after.items()
        if before.get(field) != value
    }


def record_operator_write(
    *, event_type: str, subject, actor, changes: dict
) -> PaymentProviderEvent:
    """Who changed a seller account or a payout, what moved and when: the operator's audit trail."""
    return record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=event_type,
        event_id=f"MANUAL:{subject.uuid}:{event_type}:{uuid.uuid4().hex[:12]}",
        payload={
            "subjectUuid": str(subject.uuid),
            "actorId": getattr(actor, "id", None),
            "actorEmail": getattr(actor, "email", ""),
            "at": timezone.now().isoformat(),
            "changes": changes,
        },
    )
