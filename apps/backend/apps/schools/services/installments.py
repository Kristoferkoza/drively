"""The instalment schedule a school keeps for a course.

Answers whether the learner is behind on what they agreed to pay, and never blocks a lesson: it warns whoever is about to schedule one.
"""

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseEnrollment, CourseInstallment
from ..selectors.course_settlement import get_course_settlement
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
    # Agreed, received and remaining come from the course, not from the schedule:
    # a deposit of 1000 on a 4200 course leaves 3200, not 0.
    settlement = get_course_settlement(enrollment, today=today, installments=records)
    scheduled = sum(item.amount for item in records)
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
        "totalAmount": settlement["agreed"],
        "scheduledAmount": scheduled,
        "unscheduledAmount": max(settlement["agreed"] - scheduled, 0),
        "paidAmount": settlement["received"],
        "outstandingAmount": settlement["remaining"],
        "overdueCount": len(overdue),
        "overdueAmount": settlement["overdue"],
        # The panel names the policy; it does not hold a second copy of it.
        "blocksScheduling": False,
    }


def _assert_within_price(enrollment, amount, *, replacing=None):
    """Instalments never add up to more than the price agreed at enrolment."""
    # The course row lock makes two instalments agreed at once add up before either is saved.
    price = (
        CourseEnrollment.objects.select_for_update(of=("self",))
        .values_list("total_price", flat=True)
        .get(pk=enrollment.pk)
    )
    # Zero is a price not agreed yet, so there is nothing to hold the schedule to.
    if price == 0:
        return
    others = CourseInstallment.objects.filter(enrollment=enrollment)
    if replacing is not None:
        others = others.exclude(pk=replacing.pk)
    excess = (others.aggregate(total=Sum("amount"))["total"] or 0) + amount - price
    if excess > 0:
        raise DRFValidationError(
            {"amount": f"Raty przekroczyłyby cenę kursu ({price} zł) o {excess} zł."},
            code="installments_exceed_price",
        )


@transaction.atomic
def add_installment(enrollment, *, amount, due_on, note="", created_by=None):
    if amount is None or amount <= 0:
        raise DRFValidationError(
            {"amount": "Kwota raty musi być większa od zera."}, code="amount_not_positive"
        )
    # A closed course still has its history, but nothing new is agreed on it.
    assert_enrollment_open(enrollment)
    _assert_within_price(enrollment, amount)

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
    # Lowering an instalment is always allowed, so a schedule agreed before the cap can shrink.
    if amount > locked.amount:
        _assert_within_price(locked.enrollment, amount, replacing=locked)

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
