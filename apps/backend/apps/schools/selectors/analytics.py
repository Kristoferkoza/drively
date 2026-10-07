"""School analytics: enrolments, lessons, money and where courses get stuck.

Four questions rather than twenty panels nobody reads, every series narrowed through `analytics_scope` so one decision cannot drift into seven, and the payload cached with the reader's reach in the key, two readers of one school not being interchangeable.
"""

from decimal import Decimal
from functools import partial

from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

from ..capabilities import has_capability
from ..date_windows import month_window_start
from ..models import (
    CourseEnrollment,
    CourseInstallment,
    DrivingLesson,
    DrivingLessonStatus,
)
from .analytics_cache import get_cached_analytics, reach_token, set_cached_analytics
from .analytics_scope import enrollment_reach, visible_enrollments, visible_lessons

MONTHS_BACK = 12
# Progress bands. Four buckets, because "just started", "halfway", "nearly done"
# and "done" are the four things an owner does something different about.
PROGRESS_BANDS = (
    ("0-25%", Decimal(0), Decimal("0.25")),
    ("26-50%", Decimal("0.25"), Decimal("0.5")),
    ("51-75%", Decimal("0.5"), Decimal("0.75")),
    ("76-100%", Decimal("0.75"), Decimal("1.01")),
)


_window_start = partial(month_window_start, months=MONTHS_BACK)


def _window_months(start, today):
    year, month = start.year, start.month
    while (year, month) <= (today.year, today.month):
        yield f"{year:04d}-{month:02d}"
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)


def _monthly_series(queryset, field, *, start, today):
    """Every month of the window, a quiet one as a zero rather than a gap in the chart."""
    rows = queryset.annotate(month=TruncMonth(field)).values("month").annotate(count=Count("id"))
    counts = {
        row["month"].strftime("%Y-%m"): row["count"] for row in rows if row["month"] is not None
    }
    return [
        {"month": month, "count": counts.get(month, 0)} for month in _window_months(start, today)
    ]


def build_school_analytics(membership) -> dict:
    """The panel payload, served from cache when one is warm.

    The capability is resolved before the cache is consulted, because it is part of the key.
    """

    school = membership.school
    today = timezone.localdate()
    show_money = has_capability(membership, "finances:view")

    cache_key, cached = get_cached_analytics(
        school_id=school.id,
        reach=reach_token(membership),
        show_money=show_money,
        day=today,
    )
    if cached is not None:
        return cached

    payload = _compute_school_analytics(membership=membership, today=today, show_money=show_money)
    set_cached_analytics(cache_key, payload)
    return payload


def _compute_school_analytics(*, membership, today, show_money: bool) -> dict:
    school = membership.school
    start = _window_start(today)

    # Bounded by today too: a start date typed into the future is not a month of the chart.
    enrollments = visible_enrollments(
        CourseEnrollment.objects.filter(
            school=school, started_at__gte=start, started_at__lte=today
        ),
        membership,
    )
    lessons = visible_lessons(
        DrivingLesson.objects.filter(
            school=school,
            status=DrivingLessonStatus.COMPLETED,
            starts_at__date__gte=start,
            starts_at__date__lte=today,
        ),
        membership,
    )

    # Progress bands over active courses only, and the last band is open at
    # the top: a student who drove more than the plan required lands above 100%
    # and used to fall out of every band.
    active = visible_enrollments(
        CourseEnrollment.objects.filter(school=school, status="ACTIVE", closed_at__isnull=True),
        membership,
    )
    counts = dict.fromkeys((label for label, _, _ in PROGRESS_BANDS), 0)
    for practice_done, practice_required in active.values_list(
        "practice_done", "practice_required"
    ):
        required = Decimal(practice_required or 0)
        if required <= 0:
            continue
        share = Decimal(practice_done or 0) / required
        for label, lower, upper in PROGRESS_BANDS:
            if lower <= share < upper or (share >= upper and label == PROGRESS_BANDS[-1][0]):
                counts[label] += 1
                break
    bands = [{"label": label, "count": counts[label]} for label, _, _ in PROGRESS_BANDS]

    money = None
    if show_money:
        installments = CourseInstallment.objects.filter(enrollment__in=enrollment_reach(membership))
        aggregate = installments.aggregate(
            paid=Count("id", filter=Q(paid_at__isnull=False)),
            total=Count("id"),
        )
        money = {
            "paidCount": aggregate["paid"],
            "totalCount": aggregate["total"],
            "paidAmount": sum(item.amount for item in installments if item.paid_at is not None),
            "outstandingAmount": sum(item.amount for item in installments if item.paid_at is None),
        }

    return {
        "windowFrom": start,
        "windowTo": today,
        "enrollmentsByMonth": _monthly_series(enrollments, "started_at", start=start, today=today),
        "lessonsByMonth": _monthly_series(lessons, "starts_at", start=start, today=today),
        "progressBands": bands,
        "activeStudentCount": active.count(),
        "showMoney": show_money,
        "money": money,
    }
