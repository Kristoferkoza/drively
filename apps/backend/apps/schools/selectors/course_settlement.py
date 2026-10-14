"""Where a course's money stands, one rule read on a loaded course and in a query.

Overdue wins, then paid, partly paid, nothing; a checkout refund only lowers what was received.
"""

from django.db.models import (
    Case,
    Exists,
    F,
    IntegerField,
    OuterRef,
    Subquery,
    Sum,
    Value,
    When,
)
from django.db.models.functions import Coalesce
from django.utils import timezone

from ..models import COURSE_PAYMENT_PAID_STATUSES, CourseInstallment, CourseSettlementState
from .installments import installment_is_overdue, overdue_installment_q

SETTLEMENT_STATE_ANNOTATION = "settlement_state"


def get_course_receipts(enrollment, *, installments=None):
    """Each payment the course received and when: paid instalments and the checkout net of refunds.

    Money paid before import is received too, but has no date, so callers add it to totals only.
    """
    installments = enrollment.installments.all() if installments is None else installments
    receipts = [(item.paid_at, item.amount) for item in installments if item.is_paid]
    payment = getattr(enrollment, "payment", None)
    if payment is not None and payment.status in COURSE_PAYMENT_PAID_STATUSES:
        receipts.append((payment.paid_at, payment.amount - payment.refunded_amount))
    return receipts


def sum_receipts_by_month(receipts, *, year):
    """Money received in each month of ``year``, by the local day it landed; a refund lowers its payment's month."""
    by_month = dict.fromkeys(range(1, 13), 0)
    for paid_at, amount in receipts:
        if paid_at is None:
            continue
        landed = timezone.localtime(paid_at)
        if landed.year == year:
            by_month[landed.month] += amount
    return by_month


def _state(*, has_overdue, received, agreed):
    if has_overdue:
        return CourseSettlementState.OVERDUE
    # Before "paid": a course with no price agreed yet and nothing received is not settled.
    if received <= 0:
        return CourseSettlementState.MISSING
    if received >= agreed:
        return CourseSettlementState.PAID
    return CourseSettlementState.PARTIALLY_PAID


def get_course_settlement(enrollment, *, today=None, installments=None):
    """State and amounts of one course; reads prefetched ``installments`` when the caller loaded them."""
    today = today or timezone.localdate()
    installments = list(enrollment.installments.all() if installments is None else installments)
    overdue_installments = [item for item in installments if installment_is_overdue(item, today)]
    receipts = get_course_receipts(enrollment, installments=installments)
    received = sum(amount for _, amount in receipts) + enrollment.prepaid_before_import
    agreed = enrollment.total_price
    return {
        "state": _state(has_overdue=bool(overdue_installments), received=received, agreed=agreed),
        "agreed": agreed,
        "received": received,
        "remaining": max(agreed - received, 0),
        "overdue": sum(item.amount for item in overdue_installments),
    }


def annotate_course_settlement(queryset, *, today=None):
    """The same state as ``get_course_settlement``, as ``settlement_state`` a filter or a count can use."""
    if SETTLEMENT_STATE_ANNOTATION in queryset.query.annotations:
        return queryset
    today = today or timezone.localdate()
    installments = CourseInstallment.objects.filter(enrollment=OuterRef("pk"))
    # Subqueries rather than joins: the roster already groups by course for its lesson counts.
    paid_installments = Coalesce(
        Subquery(
            installments.filter(paid_at__isnull=False)
            .values("enrollment")
            .annotate(total=Sum("amount"))
            .values("total")[:1],
            output_field=IntegerField(),
        ),
        Value(0),
    )
    checkout_net = Case(
        When(
            payment__status__in=COURSE_PAYMENT_PAID_STATUSES,
            then=F("payment__amount") - F("payment__refunded_amount"),
        ),
        default=Value(0),
        output_field=IntegerField(),
    )
    queryset = queryset.annotate(
        settlement_has_overdue=Exists(installments.filter(overdue_installment_q(today))),
        settlement_received=paid_installments + checkout_net + F("prepaid_before_import"),
    )
    return queryset.annotate(
        **{
            SETTLEMENT_STATE_ANNOTATION: Case(
                When(settlement_has_overdue=True, then=Value(CourseSettlementState.OVERDUE)),
                When(settlement_received__lte=0, then=Value(CourseSettlementState.MISSING)),
                When(
                    settlement_received__gte=F("total_price"),
                    then=Value(CourseSettlementState.PAID),
                ),
                default=Value(CourseSettlementState.PARTIALLY_PAID),
            )
        }
    )
