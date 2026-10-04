from django.db.models import Max, Sum

from apps.payments.choices import PaymentRefundStatus
from apps.payments.models import PaymentRefund

from ..models import (
    COURSE_PAYMENT_PAID_STATUSES,
    CoursePayment,
    CoursePaymentStatus,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)
from ..selectors.finances import (
    FINANCE_PAYMENT_STATUS_MISSING,
)


def sync_course_payment_refund_state(session):
    """Mirror a checkout session's SUCCEEDED refunds onto its CoursePayment.

    Recomputed from the ledger every time, so repeated calls converge instead of adding up.
    """
    payment = CoursePayment.objects.filter(provider_reference=session.provider_reference).first()
    if payment is None or payment.status not in COURSE_PAYMENT_PAID_STATUSES:
        return

    totals = PaymentRefund.objects.filter(
        checkout_session=session,
        status=PaymentRefundStatus.SUCCEEDED,
    ).aggregate(amount=Sum("amount"), last_processed_at=Max("processed_at"))
    refunded_amount = min(totals["amount"] or 0, payment.amount)

    if refunded_amount > 0 and refunded_amount >= payment.amount:
        status_value = CoursePaymentStatus.REFUNDED
    elif refunded_amount > 0:
        status_value = CoursePaymentStatus.PARTIALLY_REFUNDED
    else:
        status_value = CoursePaymentStatus.SUCCEEDED

    payment.refunded_amount = refunded_amount
    payment.refunded_at = totals["last_processed_at"] if refunded_amount > 0 else None
    payment.status = status_value
    payment.save(update_fields=("refunded_amount", "refunded_at", "status"))


def unwind_school_service_fulfilment_after_refund(session):
    """Take back what a refunded school-service order handed over.

    Scheduling never consults entitlements, so a refunded ten-hour package stayed spendable; only a full refund unwinds, and never below the hours already driven.
    """
    orders = SchoolServiceOrder.objects.filter(checkout_session=session).exclude(
        status=SchoolServiceOrderStatus.REFUNDED
    )
    if not orders.exists():
        return

    refunded_amount = (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status=PaymentRefundStatus.SUCCEEDED,
        ).aggregate(amount=Sum("amount"))["amount"]
        or 0
    )
    if refunded_amount < session.amount:
        return

    for order in orders:
        order.status = SchoolServiceOrderStatus.REFUNDED
        order.fulfillment_status = SchoolServiceOrderFulfillmentStatus.CANCELLED
        order.save(update_fields=("status", "fulfillment_status", "updated_at"))

        # Locked before used_units is read: a lesson completed at the same moment consumes
        # from this balance, and a stale count would cancel it below the hours driven.
        balance = (
            DrivingHourBalance.objects.select_for_update(of=("self",))
            .filter(service_order=order, status=DrivingHourBalanceStatus.ACTIVE)
            .order_by()
            .first()
        )
        if balance is None:
            continue
        balance.purchased_units = balance.used_units
        balance.status = DrivingHourBalanceStatus.CANCELLED
        balance.save(update_fields=("purchased_units", "status", "updated_at"))


def get_finance_payment_status(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return FINANCE_PAYMENT_STATUS_MISSING
    return payment.status


def get_finance_payment_amount(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return enrollment.total_price
    return payment.amount


def get_finance_refunded_amount(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return 0
    return payment.refunded_amount


def get_finance_outstanding_amount(enrollment):
    status_value = get_finance_payment_status(enrollment)
    if status_value in COURSE_PAYMENT_PAID_STATUSES:
        return get_finance_refunded_amount(enrollment)
    return get_finance_payment_amount(enrollment)


def is_course_paid_in_full(row):
    """What "opłacony kurs" means everywhere in finances: the charge arrived and none is owed."""
    return row["outstandingAmount"] == 0 and row["status"] in COURSE_PAYMENT_PAID_STATUSES


def is_course_partly_paid(row):
    # The charge arrived, but part or all of it has since gone back.
    return row["outstandingAmount"] > 0 and row["status"] in COURSE_PAYMENT_PAID_STATUSES


def count_course_settlement(rows):
    # Anything owed, a course never paid or money since refunded, counts as "z zaległością".
    return {
        "paidCount": sum(1 for row in rows if is_course_paid_in_full(row)),
        "overdueCount": sum(1 for row in rows if row["outstandingAmount"] > 0),
    }


def build_course_settlement_row(enrollment):
    return {
        "status": get_finance_payment_status(enrollment),
        "amount": get_finance_payment_amount(enrollment),
        "outstandingAmount": get_finance_outstanding_amount(enrollment),
    }
