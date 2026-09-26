"""The instalment schedule a school keeps for a course.

Answers whether the learner is behind on what they agreed to pay, and never blocks a lesson: it warns whoever is about to schedule one.
"""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseInstallment
from ..selectors.installments import installment_is_overdue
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
    overdue = [item for item in records if installment_is_overdue(item, today)]

    return {
        "installments": [
            {
                "uuid": item.uuid,
                "amount": item.amount,
                "dueOn": item.due_on,
                "paidAt": item.paid_at,
                "note": item.note,
                "isPaid": item.is_paid,
                "isOverdue": installment_is_overdue(item, today),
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
        raise DRFValidationError(
            {"amount": "Kwota raty musi być większa od zera."}, code="amount_not_positive"
        )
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

    A payment and its own undo racing the same instalment must not both see the pre-race state.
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
    """Undo `mark_installment_paid`.

    Undoing a payment never recorded means the same as undoing one that was, so nothing is refused.
    """
    locked = _locked(installment)
    if locked.paid_at is not None:
        locked.paid_at = None
        locked.save(update_fields=["paid_at", "updated_at"])
    return locked


@transaction.atomic
def update_installment(installment, *, amount, due_on, note=""):
    """Correct a mistake in a schedule the office typed by hand.

    Refused once paid, because the row then describes reconciled money that may already sit on a printout; no closure guard, since fixing a recording error stays allowed.
    """
    if amount is None or amount <= 0:
        raise DRFValidationError(
            {"amount": "Kwota raty musi być większa od zera."}, code="amount_not_positive"
        )

    locked = _locked(installment)
    if locked.is_paid:
        raise DRFValidationError(
            {"detail": "Rata jest już opłacona. Cofnij wpłatę, aby ją poprawić."},
            code="installment_already_paid",
        )

    locked.amount = amount
    locked.due_on = due_on
    locked.note = note or ""
    locked.save(update_fields=["amount", "due_on", "note", "updated_at"])
    return locked


@transaction.atomic
def delete_installment(installment):
    """Remove a mistaken row entirely.

    Refused once paid, because the row is then a financial record and deleting it would erase that the payment happened.
    """
    locked = _locked(installment)
    if locked.is_paid:
        raise DRFValidationError(
            {"detail": "Nie można usunąć opłaconej raty. Cofnij wpłatę, aby ją usunąć."},
            code="installment_already_paid",
        )
    locked.delete()
