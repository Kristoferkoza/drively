from dataclasses import dataclass

from django.db.models import Avg

from ...models import SchoolReviewStatus
from ..reviews import filter_reviews, get_review_rating_and_category_counts, sort_reviews


@dataclass(frozen=True)
class PublicReviewListPage:
    items: list
    total_count: int
    summary: dict


def build_public_review_summary(queryset):
    average = queryset.aggregate(average=Avg("rating"))["average"] or 0

    return {
        "averageRating": round(float(average), 2),
        "publicCount": queryset.count(),
        **get_review_rating_and_category_counts(queryset),
    }


def get_public_review_queryset(school):
    return school.reviews.filter(
        status=SchoolReviewStatus.PUBLIC,
    ).select_related("category")


def get_public_review_list_page(*, school, query_params, offset, limit):
    base_queryset = get_public_review_queryset(school)
    filtered_queryset = filter_reviews(base_queryset, query_params)
    sorted_queryset = sort_reviews(filtered_queryset, query_params.get("sortBy"))
    total_count = sorted_queryset.count()

    return PublicReviewListPage(
        items=list(sorted_queryset[offset : offset + limit]),
        total_count=total_count,
        summary=build_public_review_summary(base_queryset),
    )
