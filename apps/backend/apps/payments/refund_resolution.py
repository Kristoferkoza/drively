import logging
import uuid

from django.db import transaction
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event

from .choices import (
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
)
from .events import build_provider_event_id, record_provider_event
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentCheckoutSession,
    PaymentRefund,
)
from .notifications import notify_payment_refund_failed, notify_payment_refund_succeeded
from .providers import RefundIntent, UnknownPaymentProvider, get_provider_adapter
from .refunds import (
    _provider_order_id,
    revoke_access_after_full_refund,
    update_order_status_after_refund,
)
from .signals import payment_refund_succeeded

logger = logging.getLogger(EVENTS_LOGGER)


REFUND_MANUAL_RESOLUTION_TARGET_STATUSES = (
    PaymentRefundStatus.SUCCEEDED,
    PaymentRefundStatus.FAILED,
)

# The operator answers that make a manual "failed" a refusal, with the word the refusal uses.
OPERATOR_REFUND_STATUS_LABELS: dict[str, str] = {
    PaymentRefundStatus.PENDING: "w toku",
    PaymentRefundStatus.SUCCEEDED: "wykonany",
}


@transaction.atomic
def apply_refund_verdict(
    *,
    refund: PaymentRefund,
    verdict: str,
    source: str,
    actor=None,
    note: str = "",
    operator_check: str = "",
) -> PaymentRefund:
    """The one place that ever writes SUCCEEDED or FAILED onto a refund.

    A terminal refund is never moved again by the same verdict, two poll ticks overlapping, nor overwritten by a conflicting one: money that moved must not flip.
    """

    # The session before the refund, here and in manually_resolve_refund: two partial refunds
    # settling at once must each see the other before deciding the payment is fully refunded.
    _lock_checkout_session(refund)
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
            # A skipped event is what the operations list counts as critical: a late
            # "succeeded" after a manual "failed" is a refund that may have been paid twice.
            record_provider_event(
                event_type=_verdict_event_type(verdict),
                event_id=build_provider_event_id(
                    provider_reference=refund.provider_reference,
                    event_type=f"conflict:{verdict}",
                ),
                checkout_session=refund.checkout_session,
                refund=refund,
                payload={
                    "refundUuid": str(refund.uuid),
                    "verdict": verdict,
                    "currentStatus": refund.status,
                    "source": source,
                },
                status=PaymentProviderEventStatus.SKIPPED,
                error=(
                    f"Operator przysłał werdykt {verdict} dla zwrotu, który ma już "
                    f"status końcowy {refund.status}."
                ),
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
    if operator_check:
        confirmed_by["operatorCheck"] = operator_check
    metadata["confirmedBy"] = confirmed_by
    refund.metadata = metadata
    refund.save(update_fields=("status", "processed_at", "metadata", "updated_at"))

    record_provider_event(
        event_type=_verdict_event_type(verdict),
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

    A refund that never gets a webhook still needs a way out of PENDING, so this is a permanent operational door rather than a stopgap.
    """

    normalized_reason = reason.strip()
    if target_status not in REFUND_MANUAL_RESOLUTION_TARGET_STATUSES:
        raise PaymentCheckoutError("Nieobsługiwany docelowy status zwrotu.")
    if len(normalized_reason) < 5:
        raise PaymentCheckoutError("Podaj powód ręcznego rozstrzygnięcia zwrotu.")

    refund = PaymentRefund.objects.select_related("checkout_session").get(pk=refund.pk)
    _refuse_final_refund(refund)

    operator_check = ""
    if target_status == PaymentRefundStatus.FAILED:
        # "Failed" frees the amount for a second refund, so the operator's word comes
        # first: if it is still paying this one out, the money would leave twice.
        operator_status = _operator_refund_status(refund)
        if operator_status is not None and operator_status != PaymentRefundStatus.FAILED:
            label = OPERATOR_REFUND_STATUS_LABELS.get(operator_status)
            raise PaymentCheckoutError(
                (
                    f"Operator płatności podaje ten zwrot jako {label}, więc nie można "
                    "oznaczyć go jako nieudanego."
                    if label
                    else "Operator płatności nie potwierdził, że ten zwrot się nie powiódł, "
                    "więc nie można oznaczyć go jako nieudanego."
                ),
                code="refund_not_failed_at_operator",
            )
        operator_check = operator_status or "unavailable"

    _lock_checkout_session(refund)
    refund = PaymentRefund.objects.select_for_update(of=("self",)).get(pk=refund.pk)
    _refuse_final_refund(refund)

    return apply_refund_verdict(
        refund=refund,
        verdict=target_status,
        source="manual_admin",
        actor=actor,
        note=normalized_reason,
        operator_check=operator_check,
    )


def _lock_checkout_session(refund: PaymentRefund) -> None:
    PaymentCheckoutSession.objects.select_for_update(of=("self",)).get(
        pk=refund.checkout_session_id
    )


def _refuse_final_refund(refund: PaymentRefund) -> None:
    if refund.status in (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.FAILED):
        raise PaymentCheckoutError("Zwrot ma już status końcowy.", code="refund_already_final")


def _operator_refund_status(refund: PaymentRefund) -> str | None:
    """What the operator says about this refund, or None when it cannot be asked.

    An answer that names no status reads as "" rather than None, so it refuses instead of passing.
    """
    intent = _refund_intent(refund)
    try:
        result = get_provider_adapter(refund.provider).check_refund_status(intent)
    except (PaymentCheckoutError, UnknownPaymentProvider):
        return None
    status = result.get("status") if isinstance(result, dict) else None
    return status if isinstance(status, str) else ""


def _refund_intent(refund: PaymentRefund) -> RefundIntent:
    return RefundIntent(
        provider_reference=refund.checkout_session.provider_reference,
        order_id=_provider_order_id(refund.checkout_session),
        amount=refund.amount,
        currency=refund.currency,
        reference=refund.provider_reference,
    )


def _verdict_event_type(verdict: str) -> str:
    if verdict == PaymentRefundStatus.SUCCEEDED:
        return PaymentProviderEventType.REFUND_SUCCEEDED
    return PaymentProviderEventType.REFUND_FAILED


def reconcile_pending_refund(*, refund: PaymentRefund) -> PaymentRefund:
    """Ask the operator about one PENDING refund and apply what it says.

    Raises whatever the adapter raises, so the caller decides whether that failure stops the batch behind it.
    """

    adapter = get_provider_adapter(refund.provider)
    result = adapter.check_refund_status(_refund_intent(refund))
    verdict = result["status"]
    if verdict not in (PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.FAILED):
        return refund
    return apply_refund_verdict(refund=refund, verdict=verdict, source="poll_reconciliation")


def reconcile_pending_refunds(*, batch_size: int = 100) -> int:
    """Settle every PENDING refund the operator now has an answer for.

    One provider not being ready must not block the refunds behind it, so a failure is logged and the loop moves on.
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
