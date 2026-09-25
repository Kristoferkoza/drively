from django.db.models import Count

from apps.common.search import filter_by_words

from ..models import CourseEnrollment, SchoolReview
from ..models.choices import SchoolReviewStatus


def get_school_reviews(school):
    """Every review of one school, with what the list renders beside each."""

    return SchoolReview.objects.filter(school=school).select_related(
        "category", "author", "enrollment"
    )


def get_public_review(review_uuid):
    """The review a reader may report: only a published one is reportable."""

    return SchoolReview.objects.filter(status=SchoolReviewStatus.PUBLIC, uuid=review_uuid)


def lock_own_enrollment_for_review():
    """The course a review is written against, locked for the write.

    Any status, not only an active one: a finished course is the normal thing to review. Locked, because the one-to-one with the review is what keeps a second submit from becoming a second review.
    """

    return CourseEnrollment.objects.select_for_update(of=("self",)).select_related(
        "school",
        "course_offer",
        "course_offer__category",
    )


def _parse_rating(value):
    try:
        rating = int(value)
    except (TypeError, ValueError):
        return None
    return rating if 1 <= rating <= 5 else None


def filter_reviews(queryset, params):
    """Search words, a rating from 1 to 5 and a category code; other filters stay with the caller."""

    queryset = filter_by_words(queryset, params.get("search"), ("author_name", "comment"))

    rating = _parse_rating(params.get("rating"))
    if rating is not None:
        queryset = queryset.filter(rating=rating)

    category = (params.get("category") or "").strip()
    if category:
        queryset = queryset.filter(category__code__iexact=category)

    return queryset


def sort_reviews(queryset, sort_by):
    if sort_by == "date-asc":
        return queryset.order_by("date", "id")
    if sort_by == "rating-desc":
        return queryset.order_by("-rating", "-date", "-id")
    if sort_by == "rating-asc":
        return queryset.order_by("rating", "-date", "-id")
    return queryset.order_by("-date", "-id")


def get_review_rating_and_category_counts(queryset):
    rating_counts = {
        row["rating"]: row["count"] for row in queryset.values("rating").annotate(count=Count("id"))
    }
    category_counts = queryset.values("category__code", "category__name").annotate(
        count=Count("id")
    )
    return {
        "ratingCounts": [
            {"rating": rating, "count": rating_counts.get(rating, 0)} for rating in range(5, 0, -1)
        ],
        "categoryCounts": [
            {"code": row["category__code"], "name": row["category__name"], "count": row["count"]}
            for row in category_counts.order_by("category__display_order", "category__code")
        ],
    }
