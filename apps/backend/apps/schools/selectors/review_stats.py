"""The public rating of a school, counted from its reviews.

`DrivingSchool` used to carry `rating` and `review_count` as stored columns, and
nothing ever wrote to them after the seed. One response from
`schools/public/by-slug/` therefore said `"rating": 0`, `"reviewCount": 0` and
carried five review objects in the same body, while the school had forty. A
candidate read "0,0 Brak opinii" on a school with forty reviews.

Owner's decision, 2026-08-09: no stored counters. The numbers come from the
reviews, so the answer cannot contradict itself and there is nothing to keep in
sync.

Subqueries rather than joined aggregates on purpose. The search list already
joins `course_offers` and annotates exam counts, and a `Count` over a second
multi-valued join multiplies against the first: the school with the most course
offers would also have had the most reviews.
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

    `outer_field` names the column holding the school id, so a queryset of
    memberships can carry the same numbers as a queryset of schools.

    A school with no public reviews gets 0 and 0, which is what the product
    means by "brak opinii". That is a real state, unlike the stored zero it
    replaces, which meant "nobody recomputed this".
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

    Mirrors `get_school_practical_exam_pass_rate`: read the annotation when the
    queryset carried one, and ask the database when it did not, so a screen that
    holds a plain school object still shows the truth instead of a zero.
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
