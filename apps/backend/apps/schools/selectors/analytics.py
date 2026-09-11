"""School analytics: a dozen numbers a school owner actually asks about.

The owner narrowed this deliberately (2026-07-26, question 14): a handful of
charts now, the rest later. That is the right call, a dashboard of twenty
panels nobody reads is worse than four that answer real questions.

The four questions this answers:

* are we getting more students, or fewer (enrolments per month),
* are the cars busy (lessons per month),
* does the money arrive (instalments paid vs due, for finance roles only),
* where do courses get stuck (students by progress band).

Every series is scoped to the school and, within it, to what the reader may
see: a member scoped to a branch counts their branches' rows, a member scoped
to their own counts theirs. The rule is `analytics_scope`, shared with the six
other reports so one decision cannot drift into seven.

The payload is cached, and the reach is part of the key for the same reason the
money capability is: two readers of the same school are not interchangeable.
See `analytics_cache`.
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
    ("0-25%", Decimal("0"), Decimal("0.25")),
    ("26-50%", Decimal("0.25"), Decimal("0.5")),
    ("51-75%", Decimal("0.5"), Decimal("0.75")),
    ("76-100%", Decimal("0.75"), Decimal("1.01")),
)


_window_start = partial(month_window_start, months=MONTHS_BACK)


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
    """The panel payload, served from cache when one is warm.

    The capability is resolved *before* the cache is consulted, because it is
    part of the key: a payload built for a finance reader must never be handed
    to somebody without `finances:view`.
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

    enrollments = visible_enrollments(
        CourseEnrollment.objects.filter(school=school, started_at__gte=start),
        membership,
    )
    lessons = visible_lessons(
        DrivingLesson.objects.filter(
            school=school,
            status=DrivingLessonStatus.COMPLETED,
            starts_at__date__gte=start,
        ),
        membership,
    )

    # Progress bands over active courses only: a closed course is not stuck.
    #
    # One pass over the rows, and the last band is closed at the top: a student
    # who drove more than the plan required (a repeated manoeuvre, an extra
    # hour) lands above 100% and used to fall out of every band, so the chart
    # quietly counted fewer students than the school has.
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
        "enrollmentsByMonth": _monthly_series(enrollments, "started_at"),
        "lessonsByMonth": _monthly_series(lessons, "starts_at"),
        "progressBands": bands,
        "activeStudentCount": active.count(),
        "showMoney": show_money,
        "money": money,
    }
