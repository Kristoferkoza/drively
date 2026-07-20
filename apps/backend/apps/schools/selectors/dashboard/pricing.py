"""Pricing-related dashboard selectors."""

from django.db.models import Min

from ...capabilities import permissions_have_capability
from ...models import SchoolCourseOffer


def get_school_dashboard_pricing(school, permissions):
    if not permissions_have_capability(permissions, "pricing:view"):
        return {
            "totalOffersCount": 0,
            "activeOffersCount": 0,
            "activeCategoriesCount": 0,
            "acceptingEnrollmentsCount": 0,
            "lowestPrice": None,
        }

    offers = SchoolCourseOffer.objects.filter(school=school)
    active_offers = offers.filter(is_active=True, category__is_active=True)

    return {
        "totalOffersCount": offers.count(),
        "activeOffersCount": active_offers.count(),
        "activeCategoriesCount": active_offers.values("category_id").distinct().count(),
        "acceptingEnrollmentsCount": active_offers.filter(
            accepts_enrollments=True,
        ).count(),
        "lowestPrice": active_offers.aggregate(lowest=Min("base_price"))["lowest"],
    }
