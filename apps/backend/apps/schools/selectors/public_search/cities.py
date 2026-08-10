from collections import defaultdict

from django.db.models import Avg, Count, Q

from ...models import DrivingSchool, polish_slugify
from ..review_stats import annotate_public_review_stats

CITY_FEATURED_SCHOOLS_LIMIT = 5


def _serialize_featured_school(school: DrivingSchool) -> dict:
    return {
        "name": school.name,
        "slug": school.slug,
        "rating": float(school.rating),
        "reviewCount": school.review_count,
        "isRegistryVerified": school.is_registry_verified,
    }


def _get_featured_schools_by_city() -> dict[str, list[dict]]:
    featured_by_city: dict[str, list[dict]] = defaultdict(list)
    # `.only()` is gone with the stored columns: `rating` and `review_count` are
    # annotations now, and deferring the rest of the row to save two columns was
    # never what made this query cheap.
    schools = annotate_public_review_stats(DrivingSchool.objects.filter(is_active=True)).order_by(
        "city", "-rating", "name"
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


def get_public_city_index() -> list[dict]:
    schools = DrivingSchool.objects.filter(is_active=True)
    location_filter = Q(latitude__isnull=False, longitude__isnull=False)
    rows = (
        schools.values("city")
        .annotate(
            school_count=Count("id"),
            lat=Avg("latitude", filter=location_filter),
            lng=Avg("longitude", filter=location_filter),
        )
        .order_by("-school_count", "city")
    )
    featured_by_city = _get_featured_schools_by_city()

    return [
        {
            "city": row["city"],
            "citySlug": polish_slugify(row["city"]),
            "schoolCount": row["school_count"],
            "lat": _serialize_coordinate(row["lat"]),
            "lng": _serialize_coordinate(row["lng"]),
            "featuredSchools": featured_by_city[row["city"]],
        }
        for row in rows
    ]
