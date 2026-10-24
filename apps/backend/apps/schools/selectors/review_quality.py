"""How the school's reviews are moving, not just how they stand.

Only what the reviews page does not already answer, averaged over public reviews alone so the trend cannot drift from the number a click away, with the sample size next to every average; the two metrics `SchoolReview` records nothing for say so in the payload, and no comment text is read.
"""

from functools import partial

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

from ..date_windows import month_window_start, window_months
from ..models import SchoolReview, SchoolReviewStatus

MONTHS_BACK = 12

UNMEASURABLE = (
    {
        "metric": "NEGATIVE_REVIEW_HANDLING_TIME",
        "label": "Czas obsługi negatywnej opinii",
        "reason": (
            "SchoolReview records no internal reaction, so the interval has no "
            "end. Slice 2/8 reports the same gap as NEGATIVE_REVIEW_RESPONSE; "
            "measuring it needs a recorded reaction first, which is a product "
            "change and not an analytics one."
        ),
    },
    {
        "metric": "PROBLEM_CATEGORIES",
        "label": "Najczęstsze kategorie problemów",
        "reason": (
            "There is no manually assigned problem tag on a review. The only "
            "category a review carries is the licence category, and reading one "
            "as the other would put 'kat. B' at the top of a list of complaints."
        ),
    },
)


_window_start = partial(month_window_start, months=MONTHS_BACK)


def build_review_quality(school, *, today=None) -> dict:
    today = today or timezone.localdate()
    start = _window_start(today)

    reviews = SchoolReview.objects.filter(school=school)
    # Bounded by today too, like every other analytics series: a future date is not a month of the chart.
    in_window = reviews.filter(date__gte=start, date__lte=today)

    # `date` is a DateField, so grouping by month needs no timezone conversion -
    # unlike every other trend in this module, which starts from a datetime.
    public_by_month = {
        row["month"].strftime("%Y-%m"): row
        for row in in_window.filter(status=SchoolReviewStatus.PUBLIC)
        .annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(reviews=Count("id"), average=Avg("rating"))
    }
    arrived_by_month = {
        row["month"].strftime("%Y-%m"): row["reviews"]
        for row in in_window.annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(reviews=Count("id"))
    }
    months = list(window_months(start, today))
    trend = []
    for month in months:
        row = public_by_month.get(month)
        trend.append(
            {
                "month": month,
                "reviewCount": row["reviews"] if row else 0,
                # The sample sits next to the average on purpose: two reviews and
                # sixty produce the same kind of number and deserve different trust.
                "averageRating": round(float(row["average"]), 2) if row else None,
            }
        )
    new_reviews = [
        {"month": month, "reviewCount": arrived_by_month.get(month, 0)} for month in months
    ]

    totals = reviews.aggregate(
        total=Count("id"),
        # Counting whether a comment exists, never reading it: the spec rules out
        # sentiment analysis until there is consent to process the text.
        with_comment=Count("id", filter=~Q(comment="")),
    )
    total = totals["total"] or 0

    by_category = (
        reviews.filter(status=SchoolReviewStatus.PUBLIC)
        .values("category__code", "category__name")
        .annotate(reviews=Count("id"), average=Avg("rating"))
        .order_by("-reviews", "category__code")
    )

    return {
        "windowFrom": start,
        "windowTo": today,
        "trend": trend,
        "newReviews": new_reviews,
        "reviewCount": total,
        "withCommentCount": totals["with_comment"] or 0,
        # None rather than zero: a school with no reviews has no share, and 0%
        # would read as "nobody writes anything".
        "commentShare": (round((totals["with_comment"] or 0) * 100 / total) if total else None),
        "byCategory": [
            {
                "category": row["category__code"],
                "categoryName": row["category__name"],
                "reviewCount": row["reviews"],
                "averageRating": round(float(row["average"]), 2),
            }
            for row in by_category
        ],
        "unmeasurable": [dict(item) for item in UNMEASURABLE],
    }
