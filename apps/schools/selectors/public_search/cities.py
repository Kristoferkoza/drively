from django.db.models import Count

from ...models import DrivingSchool, polish_slugify


def get_public_city_index() -> list[dict]:
    rows = (
        DrivingSchool.objects.filter(is_active=True)
        .values("city")
        .annotate(school_count=Count("id"))
        .order_by("-school_count", "city")
    )
    return [
        {
            "city": row["city"],
            "citySlug": polish_slugify(row["city"]),
            "schoolCount": row["school_count"],
        }
        for row in rows
    ]
