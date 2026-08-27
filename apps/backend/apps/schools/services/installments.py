"""The instalment schedule a school keeps for a course (L26-FIN-02).

Money arrives by transfer or in cash and the office records it. The domain
question this answers is not "has the gateway confirmed" but "is this student
behind on what they agreed to pay", and the answer never blocks a lesson, it
warns whoever is about to schedule one (owner's decision, 2026-07-26).
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseInstallment
from .course_closure import assert_enrollment_open


def build_installment_summary(enrollment, *, installments=None) -> dict:
    """What the office needs to see at a glance, plus the warning state."""
    records = (
        list(installments)
        if installments is not None
        else list(CourseInstallment.objects.filter(enrollment=enrollment))
    )
    today = timezone.localdate()

    total = sum(item.amount for item in records)
    paid = sum(item.amount for item in records if item.is_paid)
    overdue = [item for item in records if not item.is_paid and item.due_on < today]

    return {
        "installments": [
            {
                "uuid": item.uuid,
                "amount": item.amount,
                "dueOn": item.due_on,
                "paidAt": item.paid_at,
                "note": item.note,
                "isPaid": item.is_paid,
                "isOverdue": not item.is_paid and item.due_on < today,
            }
            for item in records
        ],
        "totalAmount": total,
        "paidAmount": paid,
        "outstandingAmount": total - paid,
        "overdueCount": len(overdue),
        "overdueAmount": sum(item.amount for item in overdue),
        # The panel names the policy; it does not hold a second copy of it.
        "blocksScheduling": False,
    }


@transaction.atomic
def add_installment(enrollment, *, amount, due_on, note="", created_by=None):
    if amount is None or amount <= 0:
        raise DRFValidationError({"amount": "Kwota raty musi być większa od zera."})
    # A closed course still has its history, but nothing new is agreed on it.
    assert_enrollment_open(enrollment)

    return CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=amount,
        due_on=due_on,
        note=note or "",
        created_by=created_by,
    )


def _locked(installment):
    """Re-read the row under a row lock before a paid/unpaid decision.

    Mirrors `close_course_enrollment` (`services/course_closure.py`): the
    instance a view already fetched can be stale by the time this runs, and
    two requests racing the same instalment (a payment and a correction, or a
    payment and its own undo) must not both see the pre-race state.
    """
    return CourseInstallment.objects.select_for_update(of=("self",)).get(pk=installment.pk)


@transaction.atomic
def mark_installment_paid(installment, *, paid_at=None):
    """Record that the money arrived. Recording it twice is not an error worth
    raising, the office confirming a payment it already confirmed means the
    same thing, and refusing would only make them wonder what went wrong."""
    locked = _locked(installment)
    if locked.paid_at is None:
        locked.paid_at = paid_at or timezone.now()
        locked.save(update_fields=["paid_at", "updated_at"])
    return locked


@transaction.atomic
def unmark_installment_paid(installment):
    """Undo `mark_installment_paid` (QA-WEB-025).

    Symmetric with recording a payment twice: undoing a payment that was never
    recorded means the same thing as undoing one that was, so there is nothing
    here worth refusing either.
    """
    locked = _locked(installment)
    if locked.paid_at is not None:
        locked.paid_at = None
        locked.save(update_fields=["paid_at", "updated_at"])
    return locked


@transaction.atomic
def update_installment(installment, *, amount, due_on, note=""):
    """Correct a mistake in a schedule the office typed by hand (QA-WEB-025).

    Refused once the instalment is paid: the amount and date then describe
    money the office has already reconciled, and rewriting them here could
    drift from a contract printout that may already be in the student's
    hands. Undo the payment first (`unmark_installment_paid`) if the
    correction still needs to happen. No closure guard on purpose: unlike
    `add_installment`, this does not agree anything new, it fixes a recording
    error, and that stays fixable after the course closes.
    """
    if amount is None or amount <= 0:
        raise DRFValidationError({"amount": "Kwota raty musi być większa od zera."})

    locked = _locked(installment)
    if locked.is_paid:
        raise DRFValidationError(
            {"detail": "Rata jest już opłacona. Cofnij wpłatę, aby ją poprawić."}
        )

    locked.amount = amount
    locked.due_on = due_on
    locked.note = note or ""
    locked.save(update_fields=["amount", "due_on", "note", "updated_at"])
    return locked


@transaction.atomic
def delete_installment(installment):
    """Remove a mistaken row entirely (QA-WEB-025).

    Refused once paid: past that point the row is a financial record, not a
    draft, and deleting it would erase that the payment happened. Undo the
    payment first if the row itself turns out to be a duplicate. No closure
    guard, same reasoning as `update_installment`.
    """
    locked = _locked(installment)
    if locked.is_paid:
        raise DRFValidationError(
            {"detail": "Nie można usunąć opłaconej raty. Cofnij wpłatę, aby ją usunąć."}
        )
    locked.delete()
