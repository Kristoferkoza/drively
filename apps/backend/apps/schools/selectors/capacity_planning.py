"""Will the school get through its contracted hours, and when.

The spec is explicit about the shape: *"pierwsza
wersja ma byc prostym, wyjasnialnym obliczeniem, nie modelem ML"*. So every
number below is one subtraction or one division that a person can check by hand,
and the payload carries the inputs, not only the answer - a forecast nobody can
argue with is a forecast nobody will trust.

**Supply is not re-derived here.** `selectors/staff_workload.py` already turns
the weekly schedule, the one-off exceptions and the leave entries into
`availableHours`, `scheduledHours` and `freeHours`, and it is the definition the
staff page already shows. A second one would drift from it, and the two would
disagree in front of the same person. This module calls it once per week of the
horizon and adds the results up.

**Cancellations discount the supply rather than being reported beside it.** Of
the free hours a school books, a historically stable share evaporates: a lesson
cancelled the evening before is an hour nobody else gets. Reporting raw free
hours next to a cancellation rate leaves the reader to multiply, and most will
not. `CANCELLED` and `NO_SHOW` both count, because both waste the slot.

**The fleet is a named ceiling, not a modelled one.** Vehicles carry no
availability calendar and no instructor link, so there is no honest way to turn
them into hours. What *is* honest, and worth surfacing, is the case where a
category has instructors and no working car at all: its availability hours are
real and its capacity is zero. That is reported as its own list rather than
folded into a number.

**Time to a first lesson is the first week with any free hour**, not the time to
clear the backlog. A new student needs one hour to start, not the whole queue to
empty, and the second reading would quote months to somebody who could drive on
Thursday.
"""

from datetime import date, timedelta
from statistics import median

from django.db.models import Count, F, Q, Sum
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from .analytics_scope import visible_enrollments, visible_lessons
from .staff_workload import build_instructor_workload_rows, week_start_for

DEFAULT_HORIZON_WEEKS = 4
MIN_HORIZON_WEEKS = 2
MAX_HORIZON_WEEKS = 8

# The window the cancellation rate is measured over. Long enough to survive one
# bad fortnight, short enough that last winter does not describe this spring.
CANCELLATION_WINDOW_DAYS = 90

WASTED_LESSON_STATUSES = (
    DrivingLessonStatus.CANCELLED,
    DrivingLessonStatus.NO_SHOW,
)

# An instructor is flagged for relief when their queue is at least this many
# times the team median. A ratio rather than a fixed count, because a school of
# four instructors and a school of forty have different normal queues.
RELIEF_RATIO = 1.5


def resolve_horizon_weeks(raw_value) -> int:
    try:
        weeks = int(raw_value)
    except (TypeError, ValueError):
        return DEFAULT_HORIZON_WEEKS
    return max(MIN_HORIZON_WEEKS, min(weeks, MAX_HORIZON_WEEKS))


def cancellation_rate(membership, *, today: date) -> float:
    """The share of finished-or-abandoned lessons that nobody drove.

    `NO_SHOW` counts with `CANCELLED`: from a capacity point of view an hour
    nobody turned up for is as lost as an hour called off.

    Scoped like the supply it discounts. The plan already narrows its free hours
    to the instructors this membership reaches, so a school-wide waste rate would
    multiply one person's supply by somebody else's history, which is the mixed
    reading the scope rule exists to prevent.
    """

    since = today - timedelta(days=CANCELLATION_WINDOW_DAYS)
    lessons = DrivingLesson.objects.filter(
        school=membership.school,
        starts_at__date__gte=since,
        status__in=(DrivingLessonStatus.COMPLETED, *WASTED_LESSON_STATUSES),
    )
    counts = visible_lessons(lessons, membership).aggregate(
        total=Count("id"),
        wasted=Count("id", filter=Q(status__in=WASTED_LESSON_STATUSES)),
    )
    total = counts["total"] or 0
    if not total:
        return 0.0
    return round((counts["wasted"] or 0) / total, 4)


def outstanding_hours_by_category(membership) -> list[dict]:
    """What is still owed to current students, per licence category.

    Whose students depends on the reader: the balance below subtracts these
    hours from a supply that is already theirs alone.
    """

    rows = (
        visible_enrollments(
            CourseEnrollment.objects.filter(
                school=membership.school,
                status="ACTIVE",
                closed_at__isnull=True,
                practice_done__lt=F("practice_required"),
            ),
            membership,
        )
        .values("category")
        .annotate(
            students=Count("id"),
            hours=Sum(F("practice_required") - F("practice_done")),
        )
        .order_by("-hours")
    )
    return [
        {
            "category": row["category"],
            "studentCount": row["students"],
            "outstandingHours": float(row["hours"] or 0),
        }
        for row in rows
    ]


def _weekly_supply(membership, *, first_week: date, weeks: int) -> list[dict]:
    supply = []
    for index in range(weeks):
        week = first_week + timedelta(weeks=index)
        rows = build_instructor_workload_rows(membership=membership, week_start=week)
        supply.append(
            {
                "weekStart": week,
                "freeHours": round(sum(row["freeHours"] for row in rows), 2),
                "availableHours": round(sum(row["availableHours"] for row in rows), 2),
                "scheduledHours": round(sum(row["scheduledHours"] for row in rows), 2),
                "instructorCount": len(rows),
            }
        )
    return supply


def _instructors_needing_relief(rows: list[dict]) -> list[dict]:
    """Whose queue is well above the team's own normal, not above a fixed number."""

    queues = [row["queueCount"] for row in rows]
    if not queues:
        return []
    middle = median(queues)
    if middle <= 0:
        return []

    flagged = [row for row in rows if row["queueCount"] >= middle * RELIEF_RATIO]
    return [
        {
            # The membership itself carries no uuid; the panel identifies one by
            # its user's, the same way `operations_inbox` does.
            "membershipUuid": str(row["membership"].user.uuid),
            "name": row["membership"].user.get_full_name() or row["membership"].user.email,
            "queueCount": row["queueCount"],
            "freeHours": row["freeHours"],
        }
        for row in sorted(flagged, key=lambda row: -row["queueCount"])
    ]


def _categories_without_a_working_car(school, category_queues: list[dict]) -> list[str]:
    """Categories the school teaches and currently has no working car for.

    Availability hours say the instructors are there. This says the hours cannot
    be driven, which no amount of scheduling will fix.
    """

    working = set(
        SchoolVehicle.objects.filter(
            school=school,
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
            license_category__isnull=False,
        ).values_list("license_category__code", flat=True)
    )
    return [
        queue["category"]
        for queue in category_queues
        if queue["outstandingHours"] > 0 and queue["category"] not in working
    ]


def build_capacity_plan(membership, *, weeks=DEFAULT_HORIZON_WEEKS, today=None) -> dict:
    school = membership.school
    today = today or timezone.localdate()
    first_week = week_start_for(today)

    supply = _weekly_supply(membership, first_week=first_week, weeks=weeks)
    waste = cancellation_rate(membership, today=today)
    keep = 1 - waste

    for week in supply:
        # The number a plan should be made from: free hours minus the share that
        # history says will be cancelled or not turned up for.
        week["effectiveFreeHours"] = round(week["freeHours"] * keep, 2)

    category_queues = outstanding_hours_by_category(membership)
    outstanding = round(sum(queue["outstandingHours"] for queue in category_queues), 2)
    effective_supply = round(sum(week["effectiveFreeHours"] for week in supply), 2)
    weekly_supply = effective_supply / weeks if weeks else 0

    workload_rows = build_instructor_workload_rows(membership=membership, week_start=first_week)

    # The first week that has any capacity at all. A new student needs one hour
    # to start, not the queue to empty.
    weeks_to_first_hour = next(
        (index for index, week in enumerate(supply) if week["effectiveFreeHours"] > 0),
        None,
    )

    return {
        "horizonWeeks": weeks,
        "windowFrom": first_week,
        "windowTo": first_week + timedelta(weeks=weeks) - timedelta(days=1),
        "cancellationRate": round(waste * 100, 1),
        "weeks": supply,
        "outstandingHours": outstanding,
        "effectiveSupplyHours": effective_supply,
        # Positive is a surplus, negative is a shortfall. One subtraction, so a
        # person can check it against the two numbers above it.
        "balanceHours": round(effective_supply - outstanding, 2),
        # None rather than a large number: with no capacity at all the backlog
        # never clears, and quoting a figure would imply it eventually does.
        "weeksToClearBacklog": (
            round(outstanding / weekly_supply, 1) if weekly_supply > 0 else None
        ),
        "categoryQueues": category_queues,
        "categoriesWithoutVehicle": _categories_without_a_working_car(school, category_queues),
        "instructorsNeedingRelief": _instructors_needing_relief(workload_rows),
        "estimatedDaysToFirstLesson": (
            weeks_to_first_hour * 7 if weeks_to_first_hour is not None else None
        ),
    }
