"""The managerial half of the finances page: what the finances page still lacked.

Only the missing numbers, because re-delivering the summary, the category totals and the monthly chart would give the school two places that answer one question. Refunds and complaints stay two numbers, the average enrolment value divides by the enrolments that actually paid, and "jazdy dodatkowe" is the driving-hours service alone.
"""

from django.db.models import Count, Sum

from apps.payments.choices import PaymentComplaintStatus, PaymentPayoutStatus
from apps.payments.models import PaymentComplaint, PaymentPayout, PaymentSellerAccount

from ..models import (
    COURSE_PAYMENT_PAID_STATUSES,
    CourseEnrollment,
    CourseInstallment,
    CoursePayment,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
    SchoolServiceType,
)
from ..services.payments import (
    build_course_settlement_row,
    count_course_settlement,
    is_course_partly_paid,
)

# Payouts a school is still waiting for, as opposed to ones that landed. DRAFT
# is deliberately included: from the school's side an unsent payout and an
# unpaid one are the same thing, namely money it does not have yet.
PENDING_PAYOUT_STATUSES = (
    PaymentPayoutStatus.DRAFT,
    PaymentPayoutStatus.PENDING,
)

OPEN_COMPLAINT_STATUSES = (
    PaymentComplaintStatus.NEW,
    PaymentComplaintStatus.IN_REVIEW,
)


def _school_seller_account(school):
    """Read-only lookup, deliberately not `ensure_school_seller_account`.

    That helper creates the account, and a report must not write rows as a side effect of being opened.
    """

    return PaymentSellerAccount.objects.filter(
        source_type="school",
        source_id=str(school.uuid),
    ).first()


def _refunds(school) -> dict:
    """Money that went back out, from the mirror the course payment keeps."""

    aggregate = CoursePayment.objects.filter(
        enrollment__school=school,
        refunded_amount__gt=0,
    ).aggregate(amount=Sum("refunded_amount"), count=Count("id"))
    return {
        "amount": aggregate["amount"] or 0,
        "count": aggregate["count"] or 0,
    }


def _complaints(school) -> dict:
    """Somebody saying something is wrong, which is not the same as a refund.

    Scoped through the seller account, because a complaint hangs off the checkout session rather than off an enrolment.
    """

    seller_account = _school_seller_account(school)
    if seller_account is None:
        return {"total": 0, "open": 0, "resolved": 0, "rejected": 0}

    complaints = PaymentComplaint.objects.filter(checkout_session__seller_account=seller_account)
    return {
        "total": complaints.count(),
        "open": complaints.filter(status__in=OPEN_COMPLAINT_STATUSES).count(),
        "resolved": complaints.filter(status=PaymentComplaintStatus.RESOLVED).count(),
        "rejected": complaints.filter(status=PaymentComplaintStatus.REJECTED).count(),
    }


def _revenue_by_offer(school) -> list[dict]:
    """What each offer actually brought in, net of refunds.

    The category breakdown answers "which licence sells", this answers "which of my offers sells".
    """

    rows = (
        CoursePayment.objects.filter(
            enrollment__school=school,
            status__in=COURSE_PAYMENT_PAID_STATUSES,
            enrollment__course_offer__isnull=False,
        )
        .values(
            "enrollment__course_offer__uuid",
            "enrollment__course_offer__name",
        )
        .annotate(
            # Net, and sorted by net: ordering by gross would put an offer that
            # sold well and was refunded above one that kept its money.
            revenue=Sum("amount") - Sum("refunded_amount"),
            payments_count=Count("id"),
        )
        .order_by("-revenue")
    )
    return [
        {
            "offerUuid": str(row["enrollment__course_offer__uuid"]),
            "title": row["enrollment__course_offer__name"] or "Bez nazwy",
            "revenue": row["revenue"] or 0,
            "paymentsCount": row["payments_count"],
        }
        for row in rows
    ]


def _enrollment_economics(school) -> dict:
    """Average enrolment value, and how much of the book runs on instalments."""

    rows = [
        build_course_settlement_row(enrollment)
        for enrollment in CourseEnrollment.objects.filter(school=school).select_related("payment")
    ]
    total = len(rows)
    # The finance summary's own count, so "z N opłaconych" names the same N as its tile.
    paid_count = count_course_settlement(rows)["paidCount"]
    partly_paid_count = sum(1 for row in rows if is_course_partly_paid(row))
    # The average divides by every enrolment whose charge arrived, a refund
    # lowering the revenue rather than removing the course.
    paying_count = paid_count + partly_paid_count
    revenue = sum(
        row["amount"] - row["outstandingAmount"]
        for row in rows
        if row["status"] in COURSE_PAYMENT_PAID_STATUSES
    )

    with_installments = (
        CourseInstallment.objects.filter(enrollment__school=school)
        .values("enrollment_id")
        .distinct()
        .count()
    )

    return {
        "enrollmentCount": total,
        "paidEnrollmentCount": paid_count,
        "partlyPaidEnrollmentCount": partly_paid_count,
        # None rather than zero: "nobody has paid yet" is not "the average
        # course is worth nothing".
        "averageEnrollmentValue": (round(revenue / paying_count) if paying_count else None),
        "installmentEnrollmentCount": with_installments,
        "installmentShare": (round(with_installments * 100 / total) if total else None),
    }


def _service_revenue(school) -> dict:
    """Extra lessons, kept apart from the other services on purpose."""

    orders = SchoolServiceOrder.objects.filter(
        school=school,
        status=SchoolServiceOrderStatus.PAID,
    )
    driving = orders.filter(service_type=SchoolServiceType.DRIVING_HOURS).aggregate(
        amount=Sum("total_amount"), count=Count("id")
    )
    other = orders.exclude(service_type=SchoolServiceType.DRIVING_HOURS).aggregate(
        amount=Sum("total_amount"), count=Count("id")
    )
    return {
        "extraLessonsAmount": driving["amount"] or 0,
        "extraLessonsCount": driving["count"] or 0,
        "otherServicesAmount": other["amount"] or 0,
        "otherServicesCount": other["count"] or 0,
    }


def _settlements(school) -> dict:
    """What the operator still owes the school, and what it has already sent."""

    seller_account = _school_seller_account(school)
    if seller_account is None:
        return {
            "pendingAmount": 0,
            "pendingCount": 0,
            "paidAmount": 0,
            "paidCount": 0,
            "lastPaidAt": None,
        }

    payouts = PaymentPayout.objects.filter(seller_account=seller_account)
    pending = payouts.filter(status__in=PENDING_PAYOUT_STATUSES).aggregate(
        amount=Sum("payout_amount"), count=Count("id")
    )
    paid = payouts.filter(status=PaymentPayoutStatus.PAID).aggregate(
        amount=Sum("payout_amount"), count=Count("id")
    )
    last_paid = (
        payouts.filter(status=PaymentPayoutStatus.PAID)
        .order_by("-paid_at")
        .values_list("paid_at", flat=True)
        .first()
    )
    return {
        "pendingAmount": pending["amount"] or 0,
        "pendingCount": pending["count"] or 0,
        "paidAmount": paid["amount"] or 0,
        "paidCount": paid["count"] or 0,
        "lastPaidAt": last_paid,
    }


def build_managerial_finance(school) -> dict:
    return {
        "refunds": _refunds(school),
        "complaints": _complaints(school),
        "revenueByOffer": _revenue_by_offer(school),
        "economics": _enrollment_economics(school),
        "services": _service_revenue(school),
        "settlements": _settlements(school),
    }
