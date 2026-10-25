import uuid

from django.db import transaction
from django.utils import timezone

from .choices import (
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentProvider,
    PaymentProviderEventType,
)
from .events import record_provider_event
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutSession, PaymentComplaint, PaymentProviderEvent
from .notifications import (
    notify_payment_complaint_created,
    notify_payment_complaint_status_updated,
)
from .refunds import create_refund_for_session

PAYMENT_COMPLAINT_OPEN_STATUSES = {
    PaymentComplaintStatus.NEW,
    PaymentComplaintStatus.IN_REVIEW,
}
# The queue's status filter value that lists every open complaint, as the operations count does.
PAYMENT_COMPLAINT_OPEN_FILTER = "OPEN"


PAYMENT_COMPLAINT_FINAL_STATUSES = {
    PaymentComplaintStatus.RESOLVED,
    PaymentComplaintStatus.REJECTED,
    PaymentComplaintStatus.CANCELLED,
}


def can_cancel_payment_complaint(complaint: PaymentComplaint) -> bool:
    return complaint.status in PAYMENT_COMPLAINT_OPEN_STATUSES


def can_raise_payment_complaint(session: PaymentCheckoutSession) -> bool:
    # Reads the prefetched complaints, so a list of payments asks no query per row.
    return not any(
        complaint.status in PAYMENT_COMPLAINT_OPEN_STATUSES
        for complaint in session.complaints.all()
    )


def can_decide_payment_complaint(complaint: PaymentComplaint) -> bool:
    return complaint.status in PAYMENT_COMPLAINT_OPEN_STATUSES


def get_payment_complaint_waiting_days(complaint: PaymentComplaint) -> int | None:
    if complaint.status not in PAYMENT_COMPLAINT_OPEN_STATUSES:
        return None
    filed_on = timezone.localtime(complaint.created_at).date()
    return max((timezone.localdate() - filed_on).days, 0)


def can_reopen_payment_complaint(complaint: PaymentComplaint) -> bool:
    # A refund cannot be undone, so a complaint that created one keeps its decision.
    return complaint.status in PAYMENT_COMPLAINT_FINAL_STATUSES and complaint.refund_id is None


def build_payment_complaint_event_id(
    *,
    complaint: PaymentComplaint,
    event_type: str,
) -> str:
    if event_type == PaymentProviderEventType.COMPLAINT_UPDATED:
        return f"complaint:{complaint.uuid}:{event_type}:{uuid.uuid4().hex[:12]}"
    return f"complaint:{complaint.uuid}:{event_type}"


def record_payment_complaint_event(
    *,
    complaint: PaymentComplaint,
    event_type: str,
    actor=None,
    note: str = "",
) -> PaymentProviderEvent:
    return record_provider_event(
        event_type=event_type,
        event_id=build_payment_complaint_event_id(
            complaint=complaint,
            event_type=event_type,
        ),
        checkout_session=complaint.checkout_session,
        provider=PaymentProvider.MANUAL,
        payload={
            "complaintUuid": str(complaint.uuid),
            "complaintType": complaint.complaint_type,
            "status": complaint.status,
            "requestedAmount": complaint.requested_amount,
            "currency": complaint.currency,
            "refundUuid": str(complaint.refund.uuid) if complaint.refund else "",
            "refundAmount": complaint.refund.amount if complaint.refund else None,
            "actorEmail": getattr(actor, "email", "") or "",
            "note": note,
        },
    )


def create_payment_complaint(
    *,
    user,
    checkout_session: PaymentCheckoutSession,
    complaint_type: str,
    subject: str,
    message: str,
    contact_email: str = "",
    requested_amount: int | None = None,
) -> PaymentComplaint:
    complaint = PaymentComplaint.objects.create(
        user=user,
        checkout_session=checkout_session,
        complaint_type=complaint_type,
        subject=subject.strip(),
        message=message.strip(),
        contact_email=contact_email.strip(),
        requested_amount=requested_amount,
        currency=checkout_session.currency,
    )
    record_payment_complaint_event(
        complaint=complaint,
        event_type=PaymentProviderEventType.COMPLAINT_CREATED,
        actor=user,
    )
    notify_payment_complaint_created(complaint)
    return complaint


@transaction.atomic
def update_payment_complaint_status(
    *,
    complaint: PaymentComplaint,
    status: str,
    actor,
    resolution_note: str = "",
    create_refund: bool = False,
    refund_amount: int | None = None,
    refund_type: str | None = None,
) -> PaymentComplaint:
    complaint.refresh_from_db(from_queryset=PaymentComplaint.objects.select_for_update())
    if not can_decide_payment_complaint(complaint):
        raise PaymentCheckoutError(
            "Ta reklamacja jest już zamknięta. Aby zmienić decyzję, najpierw otwórz ją ponownie.",
            code="complaint_already_final",
        )
    return _change_payment_complaint_status(
        complaint=complaint,
        status=status,
        actor=actor,
        resolution_note=resolution_note,
        create_refund=create_refund,
        refund_amount=refund_amount,
        refund_type=refund_type,
    )


@transaction.atomic
def reopen_payment_complaint(*, complaint: PaymentComplaint, actor) -> PaymentComplaint:
    complaint.refresh_from_db(from_queryset=PaymentComplaint.objects.select_for_update())
    if not can_reopen_payment_complaint(complaint):
        raise PaymentCheckoutError(
            "Ponownie otworzyć można tylko zamkniętą reklamację bez utworzonego zwrotu.",
            code="complaint_cannot_reopen",
        )
    # The payer reads the note beside the status, so the old decision's reason goes with it.
    return _change_payment_complaint_status(
        complaint=complaint,
        status=PaymentComplaintStatus.IN_REVIEW,
        actor=actor,
    )


@transaction.atomic
def _change_payment_complaint_status(
    *,
    complaint: PaymentComplaint,
    status: str,
    actor,
    resolution_note: str = "",
    create_refund: bool = False,
    refund_amount: int | None = None,
    refund_type: str | None = None,
) -> PaymentComplaint:
    now = timezone.now()
    complaint.status = status
    complaint.handled_by = actor
    complaint.handled_at = now
    complaint.resolution_note = resolution_note.strip()
    complaint.resolved_at = now if status in PAYMENT_COMPLAINT_FINAL_STATUSES else None

    if create_refund:
        if status != PaymentComplaintStatus.RESOLVED:
            raise PaymentCheckoutError("Zwrot można utworzyć tylko przy zaakceptowanej reklamacji.")
        if complaint.complaint_type != PaymentComplaintType.REFUND_REQUEST:
            raise PaymentCheckoutError(
                "Automatyczny zwrot jest dostępny tylko dla prośby o zwrot.",
                code="refund_requires_refund_request",
            )
        if complaint.refund_id is not None:
            raise PaymentCheckoutError("To zgłoszenie ma już powiązany zwrot.")
        refund = create_refund_for_session(
            session=complaint.checkout_session,
            refund_type=refund_type or "",
            amount=refund_amount,
            reason=complaint.resolution_note,
        )
        complaint.refund = refund

    complaint.save(
        update_fields=(
            "status",
            "refund",
            "handled_by",
            "handled_at",
            "resolved_at",
            "resolution_note",
            "updated_at",
        )
    )
    record_payment_complaint_event(
        complaint=complaint,
        event_type=PaymentProviderEventType.COMPLAINT_UPDATED,
        actor=actor,
        note=complaint.resolution_note,
    )
    notify_payment_complaint_status_updated(complaint=complaint, actor=actor)
    return complaint


def cancel_payment_complaint_for_user(
    *,
    complaint: PaymentComplaint,
    user,
) -> PaymentComplaint:
    if complaint.user_id != user.id or not can_cancel_payment_complaint(complaint):
        raise PaymentCheckoutError("Tego zgłoszenia nie można już anulować.")
    return update_payment_complaint_status(
        complaint=complaint,
        status=PaymentComplaintStatus.CANCELLED,
        actor=user,
        resolution_note="Zgłoszenie anulowane przez użytkownika.",
    )
