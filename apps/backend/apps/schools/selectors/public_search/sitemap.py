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
        for school in DrivingSchool.objects.filter(
            is_active=True,
            # QA-48: the same population the search lists and the city header
            # counts. An active school with no active offer has a page that
            # says nobody takes enrolments, and putting it in the sitemap
            # invites a crawler to a dead end the product itself hides.
            # Schools only: the `cities` list below still carries every
            # active school’s city, because a city page keeps its entry even
            # at a count of zero (QA-WEB-081), and whether that city belongs
            # in a sitemap is a separate question (QA-59).
            # `distinct` because the join multiplies a school by its offers.
            course_offers__in=active_course_offers(),
        )
        .distinct()
        .only("slug", "city", "updated_at")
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
