from collections import defaultdict
from typing import Any

from django.db.models import Avg, Count, Q

from ...models import DrivingSchool, polish_slugify
from ..course_offers import active_course_offers
from ..review_stats import annotate_public_review_stats

CITY_FEATURED_SCHOOLS_LIMIT = 5


def _serialize_featured_school(school: DrivingSchool) -> dict:
    # `rating` and `review_count` are annotated onto the row by the query above.
    return {
        "name": school.name,
        "slug": school.slug,
        "rating": float(school.rating),  # type: ignore[attr-defined]
        "reviewCount": school.review_count,  # type: ignore[attr-defined]
        "isRegistryVerified": school.is_registry_verified,
    }


def _get_featured_schools_by_city() -> dict[str, list[dict]]:
    featured_by_city: dict[str, list[dict]] = defaultdict(list)
    # `.only()` is gone with the stored columns: `rating` and `review_count` are
    # annotations now, and deferring the rest of the row to save two columns was
    # never what made this query cheap.
    schools = (
        annotate_public_review_stats(
            DrivingSchool.objects.filter(
                is_active=True,
                # the same filter the search and `_get_school_counts_by_city`
                # apply. Without it a city could feature a school its own list
                # does not show and its own counter does not count.
                course_offers__in=active_course_offers(),
            )
        )
        .distinct()
        .order_by("city", "-rating", "name")
    )

    for school in schools:
        featured_schools = featured_by_city[school.city]
        if len(featured_schools) >= CITY_FEATURED_SCHOOLS_LIMIT:
            continue
        featured_schools.append(_serialize_featured_school(school))

    return featured_by_city


def _serialize_coordinate(value) -> float | None:
    if value is None:
        return None
    return float(value)


def _get_school_counts_by_city() -> dict[str, int]:
    """Schools per city, counting only the ones the city page's list shows.

    The same active-offer filter the list applies, or a registry school with no offers inflates the header without appearing below it.
    """
    counts = (
        DrivingSchool.objects.filter(
            is_active=True,
            course_offers__in=active_course_offers(),
        )
        .values("city")
        .annotate(school_count=Count("id", distinct=True))
        .values_list("city", "school_count")
    )
    return dict(counts)


def get_public_city_index() -> list[dict]:
    schools = DrivingSchool.objects.filter(is_active=True)
    location_filter = Q(latitude__isnull=False, longitude__isnull=False)
    # Ordered by the database's own collation, not Python's, so ties still
    # come out the way they always did.
    rows = (
        schools.values("city")
        .annotate(
            lat=Avg("latitude", filter=location_filter),
            lng=Avg("longitude", filter=location_filter),
        )
        .order_by("city")
    )
    featured_by_city = _get_featured_schools_by_city()
    school_counts = _get_school_counts_by_city()

    # Every active-school city keeps its entry even at a count of zero: the
    # landing page and its empty state still deserve the internal link.
    entries: list[dict[str, Any]] = [
        {
            "city": row["city"],
            "citySlug": polish_slugify(row["city"]),
            "schoolCount": school_counts.get(row["city"], 0),
            "lat": _serialize_coordinate(row["lat"]),
            "lng": _serialize_coordinate(row["lng"]),
            "featuredSchools": featured_by_city[row["city"]],
        }
        for row in rows
    ]
    # Highest count first; `sort` is stable, so cities tied on schoolCount
    # keep the alphabetical order the query above already put them in.
    entries.sort(key=lambda entry: -entry["schoolCount"])
    return entries
