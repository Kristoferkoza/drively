"""The public rating of a school, counted from its reviews.

No stored counters, so the numbers cannot contradict the reviews in the same response, and subqueries rather than joined aggregates, because a `Count` over a second multi-valued join multiplies against the first.
"""

from django.db.models import (
    Avg,
    Count,
    FloatField,
    IntegerField,
    OuterRef,
    Subquery,
    Value,
)
from django.db.models.functions import Coalesce, Round

from ..models import SchoolReview, SchoolReviewStatus

RATING_ATTR = "rating"
REVIEW_COUNT_ATTR = "review_count"


def _public_reviews(outer_field: str):
    return SchoolReview.objects.filter(
        school_id=OuterRef(outer_field),
        status=SchoolReviewStatus.PUBLIC,
    ).values("school_id")


def annotate_public_review_stats(queryset, *, outer_field: str = "pk"):
    """Adds `rating` and `review_count` read from public reviews.

    `outer_field` names the column holding the school id, so a queryset of memberships carries the same numbers as one of schools, and no reviews is an honest 0.
    """
    public = _public_reviews(outer_field)

    return queryset.annotate(
        **{
            REVIEW_COUNT_ATTR: Coalesce(
                Subquery(
                    public.annotate(value=Count("pk")).values("value"),
                    output_field=IntegerField(),
                ),
                Value(0),
            ),
            # Two decimals, the precision the dropped column had. Without it
            # the API would ship 4.057142857142857 and leave the rounding to
            # whichever client happened to be reading.
            RATING_ATTR: Round(
                Coalesce(
                    Subquery(
                        public.annotate(value=Avg("rating")).values("value"),
                        output_field=FloatField(),
                    ),
                    Value(0.0),
                ),
                2,
            ),
        }
    )


def get_public_review_stats(school) -> tuple[float, int]:
    """The same two numbers for one school, annotated or not.

    The annotation when the queryset carried one, the database when it did not, so a plain school object still shows the truth.
    """
    rating = getattr(school, RATING_ATTR, None)
    review_count = getattr(school, REVIEW_COUNT_ATTR, None)
    if rating is not None and review_count is not None:
        return float(rating), int(review_count)

    cached = getattr(school, "_public_review_stats", None)
    if cached is not None:
        return cached

    totals = SchoolReview.objects.filter(
        school=school,
        status=SchoolReviewStatus.PUBLIC,
    ).aggregate(average=Avg("rating"), total=Count("pk"))

    stats = (round(float(totals["average"] or 0.0), 2), int(totals["total"] or 0))
    school._public_review_stats = stats

    return stats
