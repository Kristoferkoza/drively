from dataclasses import dataclass

from django.db.models import Avg, Count, Q

from ...models import SchoolReviewStatus


@dataclass(frozen=True)
class PublicReviewListPage:
    items: list
    total_count: int
    summary: dict


def parse_public_review_rating_filter(value):
    try:
        rating = int(value)
    except (TypeError, ValueError):
        return None
    if rating < 1 or rating > 5:
        return None
    return rating


def build_public_review_summary(queryset):
    average = queryset.aggregate(average=Avg("rating"))["average"] or 0
    rating_counts = {
        row["rating"]: row["count"]
        for row in queryset.values("rating").annotate(count=Count("id"))
    }
    category_counts = list(
        queryset.values("category__code", "category__name")
        .annotate(count=Count("id"))
        .order_by("category__display_order", "category__code")
    )

    return {
        "averageRating": round(float(average), 2),
        "publicCount": queryset.count(),
        "ratingCounts": [
            {"rating": rating, "count": rating_counts.get(rating, 0)}
            for rating in range(5, 0, -1)
        ],
        "categoryCounts": [
            {
                "code": row["category__code"],
                "name": row["category__name"],
                "count": row["count"],
            }
            for row in category_counts
        ],
    }


def get_public_review_queryset(school):
    return school.reviews.filter(
        status=SchoolReviewStatus.PUBLIC,
    ).select_related("category")


def apply_public_review_filters(queryset, query_params):
    search = (query_params.get("search") or query_params.get("szukaj") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(author_name__icontains=search) | Q(comment__icontains=search)
        )

    rating_filter = parse_public_review_rating_filter(
        query_params.get("rating") or query_params.get("ocena")
    )
    if rating_filter is not None:
        queryset = queryset.filter(rating=rating_filter)

    category = (
        query_params.get("category") or query_params.get("kategoria") or ""
    ).strip()
    if category:
        queryset = queryset.filter(category__code__iexact=category)

    return queryset


def apply_public_review_sorting(queryset, query_params):
    sort_by = query_params.get("sortBy") or query_params.get("sortowanie")
    if sort_by == "date-asc":
        return queryset.order_by("date", "id")
    if sort_by == "rating-desc":
        return queryset.order_by("-rating", "-date", "-id")
    if sort_by == "rating-asc":
        return queryset.order_by("rating", "-date", "-id")
    return queryset.order_by("-date", "-id")


def get_public_review_list_page(*, school, query_params, offset, limit):
    base_queryset = get_public_review_queryset(school)
    filtered_queryset = apply_public_review_filters(base_queryset, query_params)
    sorted_queryset = apply_public_review_sorting(filtered_queryset, query_params)
    total_count = sorted_queryset.count()

    return PublicReviewListPage(
        items=list(sorted_queryset[offset : offset + limit]),
        total_count=total_count,
        summary=build_public_review_summary(base_queryset),
    )
