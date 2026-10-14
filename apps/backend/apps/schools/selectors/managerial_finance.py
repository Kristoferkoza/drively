"""The managerial half of the finances page: what the finances page still lacked.

Only the missing numbers, because re-delivering the summary, the category totals and the monthly chart would give the school two places that answer one question. Refunds and complaints stay two numbers, the average enrolment value divides by the enrolments that actually paid, and "jazdy dodatkowe" is the driving-hours service alone.
"""

from django.conf import settings
from django.db.models import Count, Sum

from apps.payments.choices import PaymentComplaintStatus, PaymentPayoutStatus
from apps.payments.models import PaymentComplaint, PaymentPayout
from apps.payments.seller_accounts import find_school_seller_account
from apps.payments.settlements import get_seller_payout_totals

from ..models import (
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
from .course_settlement import get_course_receipts, get_course_settlement

# Payouts under way, drafted or scheduled: from the school's side both are
# money it does not have yet. Not "pending", which the settlement card keeps for
# the net amount no payout covers so far.
IN_PROGRESS_PAYOUT_STATUSES = (
    PaymentPayoutStatus.DRAFT,
    PaymentPayoutStatus.PENDING,
)

OPEN_COMPLAINT_STATUSES = (
    PaymentComplaintStatus.NEW,
    PaymentComplaintStatus.IN_REVIEW,
)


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

    seller_account = find_school_seller_account(school)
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

    totals: dict = {}
    enrollments = (
        CourseEnrollment.objects.filter(school=school, course_offer__isnull=False)
        .select_related("payment", "course_offer")
        .prefetch_related("installments")
    )
    for enrollment in enrollments:
        # The finance page's rule, so this card and the category breakdown agree.
        receipts = get_course_receipts(enrollment)
        received = get_course_settlement(enrollment)["received"]
        offer = enrollment.course_offer
        if offer is None or not (receipts or received):
            continue
        entry = totals.setdefault(
            offer.uuid,
            {
                "offerUuid": str(offer.uuid),
                "title": offer.name or "Bez nazwy",
                "revenue": 0,
                "paymentsCount": 0,
            },
        )
        entry["revenue"] += received
        entry["paymentsCount"] += len(receipts)
    # Net, and sorted by net: ordering by gross would put an offer that
    # sold well and was refunded above one that kept its money.
    return sorted(totals.values(), key=lambda item: item["revenue"], reverse=True)


def _enrollment_economics(school) -> dict:
    """Average enrolment value, and how much of the book runs on instalments."""

    rows = [
        build_course_settlement_row(enrollment)
        for enrollment in CourseEnrollment.objects.filter(school=school)
        .select_related("payment")
        .prefetch_related("installments")
    ]
    total = len(rows)
    # The finance summary's own count, so "z N opłaconych" names the same N as its tile.
    paid_count = count_course_settlement(rows)["paidCount"]
    partly_paid_count = sum(1 for row in rows if is_course_partly_paid(row))
    # The average divides by every course some money reached, instalments and money
    # paid before import included, and a refund lowers what was received.
    paying_count = sum(1 for row in rows if row["receivedAmount"] > 0)
    revenue = sum(row["receivedAmount"] for row in rows)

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

    seller_account = find_school_seller_account(school)
    if seller_account is None:
        return {
            "inProgressAmount": 0,
            "inProgressCount": 0,
            "paidAmount": 0,
            "paidCount": 0,
            "lastPaidAt": None,
        }

    in_progress = get_seller_payout_totals(seller_account, *IN_PROGRESS_PAYOUT_STATUSES)
    paid = get_seller_payout_totals(seller_account, PaymentPayoutStatus.PAID)
    last_paid = (
        PaymentPayout.objects.filter(seller_account=seller_account, status=PaymentPayoutStatus.PAID)
        .order_by("-paid_at")
        .values_list("paid_at", flat=True)
        .first()
    )
    return {
        "inProgressAmount": in_progress["amount"],
        "inProgressCount": in_progress["count"],
        "paidAmount": paid["amount"],
        "paidCount": paid["count"],
        "lastPaidAt": last_paid,
    }


def build_managerial_finance(school) -> dict:
    return {
        "refunds": _refunds(school),
        "complaints": _complaints(school),
        "revenueByOffer": _revenue_by_offer(school),
        "economics": _enrollment_economics(school),
        "services": _service_revenue(school),
        # Payouts from the platform exist only with the marketplace; off, the block is absent, not zero.
        "settlements": _settlements(school) if settings.FEATURE_MARKETPLACE else None,
    }
