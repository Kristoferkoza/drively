"""School analytics: a dozen numbers a school owner actually asks about (L26-AN-05).

The owner narrowed this deliberately (2026-07-26, question 14): a handful of
charts now, the rest later. That is the right call — a dashboard of twenty
panels nobody reads is worse than four that answer real questions.

The four questions this answers:

* are we getting more students, or fewer (enrolments per month),
* are the cars busy (lessons per month),
* does the money arrive (instalments paid vs due, for finance roles only),
* where do courses get stuck (students by progress band).

Every series is scoped to the school and computed from live rows. There is no
cache: at this data size caching would add a staleness bug in exchange for
milliseconds nobody notices. When a school has years of history and the query
starts to hurt, caching is a real task with a real reason — not now.
"""

from datetime import date
from decimal import Decimal

from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

from ..capabilities import has_capability
from ..models import (
    CourseEnrollment,
    CourseInstallment,
    DrivingLesson,
    DrivingLessonStatus,
)
from .analytics_cache import get_cached_analytics, set_cached_analytics

MONTHS_BACK = 12
# Progress bands. Four buckets, because "just started", "halfway", "nearly done"
# and "done" are the four things an owner does something different about.
PROGRESS_BANDS = (
    ("0-25%", Decimal("0"), Decimal("0.25")),
    ("26-50%", Decimal("0.25"), Decimal("0.5")),
    ("51-75%", Decimal("0.5"), Decimal("0.75")),
    ("76-100%", Decimal("0.75"), Decimal("1.01")),
)


def _month_start(value: date) -> date:
    return value.replace(day=1)


def _window_start(today: date) -> date:
    year = today.year
    month = today.month - (MONTHS_BACK - 1)
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def _monthly_series(queryset, field):
    rows = (
        queryset.annotate(month=TruncMonth(field))
        .values("month")
        .annotate(count=Count("id"))
        .order_by("month")
    )
    return [
        {"month": row["month"].strftime("%Y-%m"), "count": row["count"]}
        for row in rows
        if row["month"] is not None
    ]


def build_school_analytics(membership) -> dict:
    """The panel payload, served from cache when one is warm (L26-AN-09).

    The capability is resolved *before* the cache is consulted, because it is
    part of the key: a payload built for a finance reader must never be handed
    to somebody without `finances:view`.
    """

    school = membership.school
    today = timezone.localdate()
    show_money = has_capability(membership, "finances:view")

    cache_key, cached = get_cached_analytics(
        school_id=school.id,
        show_money=show_money,
        day=today,
    )
    if cached is not None:
        return cached

    payload = _compute_school_analytics(school=school, today=today, show_money=show_money)
    set_cached_analytics(cache_key, payload)
    return payload


def _compute_school_analytics(*, school, today, show_money: bool) -> dict:
    start = _window_start(today)

    enrollments = CourseEnrollment.objects.filter(school=school, started_at__gte=start)
    lessons = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.COMPLETED,
        starts_at__date__gte=start,
    )

    # Progress bands over active courses only: a closed course is not stuck.
    #
    # One pass over the rows, and the last band is closed at the top: a student
    # who drove more than the plan required (a repeated manoeuvre, an extra
    # hour) lands above 100% and used to fall out of every band, so the chart
    # quietly counted fewer students than the school has.
    active = CourseEnrollment.objects.filter(school=school, status="ACTIVE", closed_at__isnull=True)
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
        installments = CourseInstallment.objects.filter(enrollment__school=school)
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
        "enrollmentsByMonth": _monthly_series(enrollments, "started_at"),
        "lessonsByMonth": _monthly_series(lessons, "starts_at"),
        "progressBands": bands,
        "activeStudentCount": active.count(),
        "showMoney": show_money,
        "money": money,
    }
