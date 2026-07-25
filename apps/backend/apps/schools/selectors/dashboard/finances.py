"""Finance-related dashboard selectors."""

from django.db.models import F, Q, Sum
from django.utils import timezone

from ...capabilities import permissions_have_capability
from ...models import COURSE_PAYMENT_PAID_STATUSES, CoursePayment
from ...presenters.dates import MONTH_LABELS


def get_school_dashboard_finances(school, permissions):
    if not permissions_have_capability(permissions, "finances:view"):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    rows = (
        CoursePayment.objects.filter(
            Q(enrollment__school=school) | Q(course_offer__school=school),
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
