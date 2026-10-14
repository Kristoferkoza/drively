"""Finance-related dashboard selectors."""

from django.db.models import F, Q, Sum
from django.utils import timezone

from ...capabilities import permissions_have_capability
from ...models import (
    COURSE_PAYMENT_PAID_STATUSES,
    CourseEnrollment,
    CourseInstallment,
    CoursePayment,
    SchoolStaffDataScope,
)
from ...presenters.dates import MONTH_LABELS
from ..analytics_scope import enrollment_reach
from ..course_settlement import get_course_receipts, sum_receipts_by_month


def get_school_dashboard_finances(membership, permissions):
    if not permissions_have_capability(permissions, "finances:view"):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    enrollments = (
        CourseEnrollment.objects.filter(id__in=enrollment_reach(membership))
        # Only courses paid something this year, the one year the chart shows.
        .filter(
            Q(id__in=CourseInstallment.objects.filter(paid_at__year=year).values("enrollment_id"))
            | Q(payment__paid_at__year=year)
        )
        .select_related("payment")
        .prefetch_related("installments")
    )
    # The finance page's rule: instalments and the checkout, each in the month it was paid.
    receipts = (
        receipt for enrollment in enrollments for receipt in get_course_receipts(enrollment)
    )
    revenue_by_month = sum_receipts_by_month(receipts, year=year)
    if membership.data_scope == SchoolStaffDataScope.SCHOOL:
        # A payment bought straight off an offer has no enrolment yet and so
        # belongs to nobody in particular, which only a school-wide reader counts.
        unenrolled = (
            CoursePayment.objects.filter(
                enrollment__isnull=True,
                course_offer__school=membership.school,
                status__in=COURSE_PAYMENT_PAID_STATUSES,
                paid_at__year=year,
            )
            .values("paid_at__month")
            .annotate(revenue=Sum(F("amount") - F("refunded_amount")))
        )
        for item in unenrolled:
            revenue_by_month[item["paid_at__month"]] += item["revenue"] or 0
    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]
