"""Finance-related dashboard selectors."""

from django.db.models import Q, Sum
from django.utils import timezone

from ...models import CoursePayment, CoursePaymentStatus
from ...permissions import FINANCE_VIEW_PERMISSION_KEYS, has_any_work_permission

MONTH_LABELS = [
    ("Sty", "Styczeń"),
    ("Lut", "Luty"),
    ("Mar", "Marzec"),
    ("Kwi", "Kwiecień"),
    ("Maj", "Maj"),
    ("Cze", "Czerwiec"),
    ("Lip", "Lipiec"),
    ("Sie", "Sierpień"),
    ("Wrz", "Wrzesień"),
    ("Paź", "Październik"),
    ("Lis", "Listopad"),
    ("Gru", "Grudzień"),
]


def get_school_dashboard_finances(school, permissions):
    if not has_any_work_permission(permissions, FINANCE_VIEW_PERMISSION_KEYS):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    rows = (
        CoursePayment.objects.filter(
            Q(enrollment__school=school) | Q(course_offer__school=school),
            status=CoursePaymentStatus.SUCCEEDED,
            paid_at__year=year,
        )
        .values("paid_at__month")
        .annotate(revenue=Sum("amount"))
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
