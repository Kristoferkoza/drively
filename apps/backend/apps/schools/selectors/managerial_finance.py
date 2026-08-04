"""The managerial half of the finances page (AN-010).

Slice 4/8 of `L26-AN-10`. AN-010 says "rozszerzyc obecne finanse o", and that
word matters: half of its list is already on the page and already in the data
dictionary. Re-delivering those numbers here would give the school two places
that answer the same question and eventually disagree. So this module adds only
what was missing.

| AN-010 asks for | Where it lives |
|---|---|
| przychod brutto i netto | already: `build_finance_summary` |
| kwota oplacona i nalezna | already: `build_finance_summary` |
| prowizje Drively | already: `build_finance_summary` |
| przychod per kategoria | already: `build_finance_category_totals` |
| wykres przychodu miesiecznego | already: `build_finance_monthly_revenue` |
| zaleglosci wg wieku | slice 3/8: `receivables_aging` |
| **zwroty i reklamacje** | here |
| **przychod per oferta** | here |
| **srednia wartosc zapisu** | here |
| **udzial rat** | here |
| **przychod z jazd dodatkowych** | here |
| **rozliczenia oczekujace i zakonczone** | here |

Three decisions worth stating.

**Refunds and complaints are two different numbers, not one.** A refund is money
that went back; a complaint is somebody saying something is wrong, which may or
may not end in a refund. Adding them would double-count every complaint that was
resolved with one, and hide every complaint that was rejected - which is the half
a school most needs to see.

**Average enrolment value divides by enrolments that actually paid.** A course
the office created and nobody ever paid for is not a cheap course, it is an
unpaid one, and counting it in the denominator would report the school's average
as lower than any price it charges. How many such courses exist is a separate
number in the same block, so the gap stays visible instead of being averaged
away.

**Extra-lesson revenue is only the driving-hours service.** `SchoolServiceOrder`
covers medical exams, materials and car rental too. Summing all of them under
"jazdy dodatkowe" would answer a different question than the one AN-010 asks, so
the other service types are reported separately rather than folded in.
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

    That helper creates the account when it is missing, and a report must not
    write rows as a side effect of being opened. A school that has never sold
    anything simply has no account yet, and zero is the honest answer.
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

    Scoped through the seller account rather than through the enrolment: a
    complaint hangs off the checkout session, and a school's sessions are the
    ones sold on its behalf whether they bought a course or a service.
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

    The category breakdown already on the page answers "which licence sells";
    this answers "which of my offers sells", which is the question behind
    changing a price or retiring a variant.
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
            # Net, and sorted by net. Summing gross and subtracting afterwards
            # would order the list by a number it does not display: an offer
            # that sold well and was refunded would sit above one that kept its
            # money.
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

    enrollments = CourseEnrollment.objects.filter(school=school)
    total = enrollments.count()

    paid = CoursePayment.objects.filter(
        enrollment__school=school,
        status__in=COURSE_PAYMENT_PAID_STATUSES,
    ).aggregate(amount=Sum("amount"), refunded=Sum("refunded_amount"), count=Count("id"))
    revenue = (paid["amount"] or 0) - (paid["refunded"] or 0)

    # The denominator is enrolments that paid, not every enrolment. Written as
    # a distinct count over the payment rows rather than as a plain count, so it
    # stays correct if a course is ever allowed more than one payment.
    paying_enrollments = (
        CoursePayment.objects.filter(
            enrollment__school=school,
            status__in=COURSE_PAYMENT_PAID_STATUSES,
        )
        .values("enrollment_id")
        .distinct()
        .count()
    )

    with_installments = (
        CourseInstallment.objects.filter(enrollment__school=school)
        .values("enrollment_id")
        .distinct()
        .count()
    )

    return {
        "enrollmentCount": total,
        "payingEnrollmentCount": paying_enrollments,
        # None rather than zero: "nobody has paid yet" is not "the average
        # course is worth nothing".
        "averageEnrollmentValue": (
            round(revenue / paying_enrollments) if paying_enrollments else None
        ),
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
