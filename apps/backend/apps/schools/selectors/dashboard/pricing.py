"""Pricing-related dashboard selectors."""

from django.db.models import Count, Min, Q

from ...models import SchoolCourseOffer
from .tile_gate import dashboard_tile


@dashboard_tile(
    "pricing:view",
    empty={
        "totalOffersCount": 0,
        "activeOffersCount": 0,
        "activeCategoriesCount": 0,
        "acceptingEnrollmentsCount": 0,
        "lowestPrice": None,
    },
)
def get_school_dashboard_pricing(membership):
    active = Q(is_active=True, category__is_active=True)
    return SchoolCourseOffer.objects.filter(school=membership.school).aggregate(
        totalOffersCount=Count("id"),
        activeOffersCount=Count("id", filter=active),
        activeCategoriesCount=Count("category_id", filter=active, distinct=True),
        acceptingEnrollmentsCount=Count("id", filter=active & Q(accepts_enrollments=True)),
        lowestPrice=Min("base_price", filter=active),
    )
