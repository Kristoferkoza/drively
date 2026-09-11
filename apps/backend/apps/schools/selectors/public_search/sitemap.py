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
            # the same population the search lists and the city header
            # counts. An active school with no active offer has a page that
            # says nobody takes enrolments, and putting it in the sitemap
            # invites a crawler to a dead end the product itself hides.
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
    # A city whose schools have all lost their offers keeps its page and its
    # internal link, and loses its sitemap entry. The page says nobody there
    # takes enrolments, which is worth showing somebody already on the site and
    # is not worth inviting a search engine to. The count is the one the city
    # header promises, so the entry comes back by itself the day an offer does.
    cities = [
        {"citySlug": entry["citySlug"]} for entry in get_public_city_index() if entry["schoolCount"]
    ]
    return {"schools": schools, "courseOffers": course_offers, "cities": cities}
