"""How the school's reviews are moving, not just how they stand (AN-012).

Slice 6/8 of `L26-AN-10`. Same discipline as slice 4: half of AN-012 is already
delivered, and delivering it twice would give a school two places that answer one
question. The reviews page summary (`api/reviews.py:build_review_summary`)
already carries the rating distribution, the pending and hidden counts, and the
review count per licence category.

| AN-012 asks for | Where it lives |
|---|---|
| rozklad ocen | already: `build_review_summary` |
| opinie oczekujace i ukryte | already: `build_review_summary` |
| **trend sredniej publicznych opinii** | here |
| **liczba nowych opinii** | here |
| **udzial opinii z komentarzem** | here |
| **porownanie kategorii prawa jazdy** | here (the summary counts them; this rates them) |
| czas obslugi negatywnej opinii | **not measurable**, see below |
| najczestsze recznie przypisane kategorie problemow | **not measurable**, see below |

**Two of the eight cannot be measured, and the payload says so** rather than
omitting them. `SchoolReview` records no internal reaction of any kind, so the
time to handle a negative review has no end timestamp - the same finding slice
2/8 reported for `NEGATIVE_REVIEW_RESPONSE`, and stated the same way here so the
two reports agree. It also has no problem-category field: its `category` is the
licence category, not a manually assigned problem tag, and reading one as the
other would put "kat. B" at the top of a list of complaints.

**The average follows the definition the reviews page already uses**: public
reviews only. A trend computed over pending and hidden ones would drift from the
number shown a click away, and the school would have no way to tell which is
wrong.

**Sample size travels with every average.** A month with two reviews and a month
with sixty produce the same kind of number and deserve very different trust, so
`reviewCount` sits next to every `averageRating` rather than being available
somewhere else. AN-012 does not ask for a confidence interval and this does not
invent one; it just refuses to show an average with the sample hidden.

**No sentiment analysis**, which AN-012 rules out explicitly until there is real
data and consent to process the text. Nothing here reads a comment; it only
counts whether one exists.
"""

from datetime import date

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncMonth
from django.utils import timezone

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


def _window_start(today: date) -> date:
    year = today.year
    month = today.month - (MONTHS_BACK - 1)
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)


def build_review_quality(school, *, today=None) -> dict:
    today = today or timezone.localdate()
    start = _window_start(today)

    reviews = SchoolReview.objects.filter(school=school)
    in_window = reviews.filter(date__gte=start)

    # `date` is a DateField, so grouping by month needs no timezone conversion -
    # unlike every other trend in this module, which starts from a datetime.
    monthly = (
        in_window.filter(status=SchoolReviewStatus.PUBLIC)
        .annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(reviews=Count("id"), average=Avg("rating"))
        .order_by("month")
    )
    trend = [
        {
            "month": row["month"].strftime("%Y-%m"),
            "reviewCount": row["reviews"],
            # The sample sits next to the average on purpose: two reviews and
            # sixty produce the same kind of number and deserve different trust.
            "averageRating": round(float(row["average"]), 2),
        }
        for row in monthly
        if row["month"] is not None
    ]

    new_by_month = (
        in_window.annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(reviews=Count("id"))
        .order_by("month")
    )
    new_reviews = [
        {"month": row["month"].strftime("%Y-%m"), "reviewCount": row["reviews"]}
        for row in new_by_month
        if row["month"] is not None
    ]

    totals = reviews.aggregate(
        total=Count("id"),
        # Counting whether a comment exists, never reading it: AN-012 rules out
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
