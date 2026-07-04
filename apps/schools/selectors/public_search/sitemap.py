from ...models import DrivingSchool, polish_slugify
from ..course_offers import active_course_offers
from .cities import get_public_city_index


def get_public_sitemap_index() -> dict:
    schools = [
        {
            "slug": school.slug,
            "citySlug": polish_slugify(school.city),
            "updatedAt": school.updated_at.isoformat(),
        }
        for school in DrivingSchool.objects.filter(is_active=True).only(
            "slug", "city", "updated_at"
        )
    ]
    course_offers = [
        {
            "uuid": str(offer.uuid),
            "schoolSlug": offer.school.slug,
            "citySlug": polish_slugify(offer.school.city),
            "updatedAt": offer.updated_at.isoformat(),
        }
        for offer in active_course_offers()
    ]
    cities = [{"citySlug": entry["citySlug"]} for entry in get_public_city_index()]
    return {"schools": schools, "courseOffers": course_offers, "cities": cities}
