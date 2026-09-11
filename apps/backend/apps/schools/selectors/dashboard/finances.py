"""Finance-related dashboard selectors."""

from django.db.models import F, Q, Sum
from django.utils import timezone

from ...capabilities import permissions_have_capability
from ...models import COURSE_PAYMENT_PAID_STATUSES, CoursePayment
from ...models.choices import SchoolStaffDataScope
from ...presenters.dates import MONTH_LABELS
from ..analytics_scope import enrollment_reach


def get_school_dashboard_finances(membership, permissions):
    if not permissions_have_capability(permissions, "finances:view"):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    reach = Q(enrollment__in=enrollment_reach(membership))
    if membership.data_scope == SchoolStaffDataScope.SCHOOL:
        reach |= Q(course_offer__school=membership.school)
    rows = (
        # A payment reaches its scope through the enrolment. One bought
        # straight off an offer has no enrolment yet and so belongs to nobody
        # in particular, which only a school-wide reader counts.
        CoursePayment.objects.filter(
            reach,
            status__in=COURSE_PAYMENT_PAID_STATUSES,
            paid_at__year=year,
        )
        .values("paid_at__month")
        .annotate(revenue=Sum(F("amount") - F("refunded_amount")))
    )
    revenue_by_month = {item["paid_at__month"]: item["revenue"] or 0 for item in rows}
    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]
