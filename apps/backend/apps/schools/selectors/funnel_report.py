"""The discovery funnel as one school reads it (L26-AN-04).

Owner's ruling of 2026-07-31: **a school sees its own funnel and nothing else**.
No market benchmark, no "average school in your city": with a dozen schools in a
city an average is reversible to a single competitor, and publishing that would
make the marketplace a place where your numbers leak to the school next door.

Four steps, and they come from two different sources on purpose:

* seen in results, profile opened, offer opened - from ``FunnelEvent``, the only
  place a browser step exists at all;
* paid - from the enrolments, because a payment is in the ledger and a beacon is
  not. A blocked script costs the top of the funnel a visitor; it must never
  cost the bottom of it a sale that really happened.

Counts are **distinct sessions**, not rows: the same person reloading a profile
twice is one person who opened it. The last step counts enrolments, which are
people by construction.
"""

from datetime import timedelta

from django.db.models import Count
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    FunnelEvent,
    FunnelEventType,
)

DEFAULT_WINDOW_DAYS = 30
MAX_WINDOW_DAYS = 365

# Order matters: this is the funnel, top to bottom.
FUNNEL_STEPS = (
    (FunnelEventType.SCHOOL_LISTED, "Pokazana w wynikach"),
    (FunnelEventType.SCHOOL_OPENED, "Otwarcie profilu"),
    (FunnelEventType.OFFER_OPENED, "Otwarcie oferty"),
)
PAID_STEP_LABEL = "Opłacony zapis"


def resolve_window_days(raw_value) -> int:
    """Clamp the requested window instead of failing on a silly number."""
    try:
        days = int(raw_value)
    except (TypeError, ValueError):
        return DEFAULT_WINDOW_DAYS
    return max(1, min(days, MAX_WINDOW_DAYS))


def _count_paid(school, since):
    """Enrolments bought through Drively in the window.

    ``MARKETPLACE`` is the only source that means "this sale came from the
    funnel"; a student the school added by hand did not walk this path and
    counting them would turn the conversion rate into fiction.
    """
    enrollments = CourseEnrollment.objects.filter(
        school=school,
        source=CourseEnrollmentSource.MARKETPLACE,
        created_at__gte=since,
    )
    return enrollments.count()


def build_school_funnel(school, *, window_days=DEFAULT_WINDOW_DAYS) -> dict:
    since = timezone.now() - timedelta(days=window_days)

    counted = dict(
        FunnelEvent.objects.filter(
            school=school,
            occurred_at__gte=since,
            event_type__in=[event_type for event_type, _ in FUNNEL_STEPS],
        )
        .values_list("event_type")
        .annotate(people=Count("session_key", distinct=True))
    )

    steps = [
        {
            "step": event_type,
            "label": label,
            "people": counted.get(event_type, 0),
        }
        for event_type, label in FUNNEL_STEPS
    ]
    steps.append(
        {
            "step": "PAID",
            "label": PAID_STEP_LABEL,
            "people": _count_paid(school, since),
        }
    )

    # Share of the step above, not of the top: "half the people who opened the
    # offer paid" is a sentence somebody can act on; "3% of everyone who saw us"
    # is the same number said in a way that hides which step leaks.
    for index, step in enumerate(steps):
        previous = steps[index - 1]["people"] if index else 0
        step["conversionFromPrevious"] = (
            round(step["people"] * 100 / previous) if index and previous else None
        )

    # A school with nothing recorded is not a school nobody visited: the log
    # simply has no answer for that window yet, and four zeros would read as one.
    measured = any(step["people"] for step in steps)

    return {
        "windowDays": window_days,
        "steps": steps,
        "isMeasured": measured,
    }
