from dataclasses import dataclass

from django.db.models import Prefetch, Q
from django.utils import timezone

from apps.licensing.services import build_eligibility

from ...models import (
    DrivingSchool,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    SchoolReview,
    SchoolReviewStatus,
    SchoolService,
    SchoolVehicle,
    SchoolVehicleStatus,
    polish_slugify,
)
from ..course_offers import active_course_offers, attach_taken_seats
from ..pass_rate import annotate_practical_exam_pass_rate, get_public_pass_rate
from ..review_stats import annotate_public_review_stats
from .availability import get_nearest_availability_by_school
from .filters import (
    PUBLIC_SCHOOL_SORT_VALUES,
    apply_course_offer_filters,
    apply_school_filters,
    get_public_school_search_filters,
)
from .location import apply_location_filter


@dataclass(frozen=True)
class PublicSchoolSearchPage:
    items: list
    total_count: int
    # True when a radius was asked for, matched nothing, and was ignored so the
    # page would not claim a city has no schools. The client has to say this out
    # loud: silently widening is the same lie in the other direction.
    location_widened: bool = False


def _city_names_for_slug(city_slug: str) -> list[str]:
    """City names whose slug is this one.

    The slug is computed, not stored: the serializers derive it with
    `polish_slugify`, so there is no column to filter on. Resolving it back to
    names keeps one definition of the slug rather than a second one written in
    SQL, and the list is short because it is the distinct cities of active
    schools.

    Exactness is the whole point of the parameter. `city` matches with
    `icontains`, so a picked "Ruda" also returned schools from "Ruda Slaska",
    which is a different city and a wrong answer to a question the learner had
    answered precisely.
    """
    return [
        name
        for name in DrivingSchool.objects.filter(is_active=True)
        .values_list("city", flat=True)
        .distinct()
        if polish_slugify(name) == city_slug
    ]


def get_school_course_offers(school):
    return list(getattr(school, "prefetched_active_offers", []))


def can_user_start_course(user, category):
    birth_date = user.birth_date if user and user.is_authenticated else None
    eligibility = build_eligibility(
        category,
        birth_date,
        today=timezone.localdate(),
    )
    return eligibility["canStartCourse"]


def apply_available_now_filter(items, user, *, enabled):
    if not enabled:
        return items

    available_items = []
    for school in items:
        available_offers = [
            offer
            for offer in get_school_course_offers(school)
            if can_user_start_course(user, offer.category)
        ]
        if not available_offers:
            continue
        school.prefetched_active_offers = available_offers
        available_items.append(school)
    return available_items


def get_school_min_course_price(school):
    prices = [offer.base_price for offer in get_school_course_offers(school)]
    return min(prices) if prices else None


def apply_min_pass_rate_filter(items, min_pass_rate):
    # QA-DATA-001: a school below the publication sample threshold has no pass
    # rate to compare (get_public_pass_rate returns None, L26-SEC-12). Filtering
    # on the raw, unpublished value let the threshold on either side of a
    # minPassRate query be read back as the hidden percentage itself.
    if min_pass_rate is None:
        return items
    return [
        school
        for school in items
        if (public_pass_rate := get_public_pass_rate(school)) is not None
        and public_pass_rate >= min_pass_rate
    ]


def sort_public_school_items(items, sort):
    if sort not in PUBLIC_SCHOOL_SORT_VALUES:
        sort = "rating"
    if sort == "distance" and not any(
        getattr(school, "distance_km", None) is not None for school in items
    ):
        sort = "rating"

    if sort == "price":
        return sorted(
            items,
            key=lambda school: (
                get_school_min_course_price(school) is None,
                get_school_min_course_price(school) or 0,
                school.name,
            ),
        )
    if sort == "pass_rate":
        # QA-DATA-001: same reasoning as the filter above, ordering by the raw
        # value would leak it through rank changes at the sample threshold.
        return sorted(
            items,
            key=lambda school: (
                get_public_pass_rate(school) is None,
                -(get_public_pass_rate(school) or 0),
                school.name,
            ),
        )
    if sort == "distance":
        return sorted(
            items,
            key=lambda school: (
                getattr(school, "distance_km", None) is None,
                getattr(school, "distance_km", 0) or 0,
                school.name,
            ),
        )
    return sorted(items, key=lambda school: (-float(school.rating), school.name))


def _offers_with_prefetched_details(offers_queryset):
    """``offers_queryset``, with its active variants and theory options
    collected onto an attribute a filtered manager call cannot bypass.

    `PublicCourseOfferPreviewSerializer` reads `offer.variants`/`theory_options`
    through a *filtered* manager call, and a filtered call ignores a plain
    prefetch (L26-RUN-07): the route paid for the prefetch and then repeated it
    per offer. They hang off the offers queryset rather than being written as
    `course_offers__variants`, because a prefetch cannot traverse a relation
    that was itself collected into `to_attr`: the offers the serializer reads
    are that list, not the manager Django would follow.
    """
    return offers_queryset.prefetch_related(
        Prefetch(
            "variants",
            queryset=SchoolCourseVariant.objects.filter(
                is_active=True,
                accepts_enrollments=True,
            ),
            to_attr="prefetched_active_variants",
        ),
        Prefetch(
            "theory_options",
            queryset=SchoolCourseTheoryOption.objects.filter(is_active=True),
            to_attr="prefetched_active_theory_options",
        ),
    )


def get_public_driving_school_detail_queryset():
    offers_with_details = _offers_with_prefetched_details(
        active_course_offers().order_by("category__display_order", "base_price")
    )
    return annotate_public_review_stats(
        annotate_practical_exam_pass_rate(DrivingSchool.objects.filter(is_active=True))
    ).prefetch_related(
        Prefetch(
            "services",
            queryset=SchoolService.objects.filter(
                is_active=True,
                available_standalone=True,
                standalone_price__gt=0,
            )
            .prefetch_related("categories")
            .order_by("sort_order", "name"),
            to_attr="prefetched_public_standalone_services",
        ),
        # Same reasoning as offers above: `PublicDrivingSchoolDetailSerializer`
        # reads all three of these through a filtered manager call
        # (`school.course_offers.filter(...)`, twice per school; `.vehicles`;
        # `.reviews`), so a plain prefetch on the relation was paid for and
        # discarded on every field.
        Prefetch(
            "course_offers",
            queryset=offers_with_details,
            to_attr="prefetched_active_offers",
        ),
        Prefetch(
            "vehicles",
            queryset=SchoolVehicle.objects.filter(
                is_active=True,
                status=SchoolVehicleStatus.ACTIVE,
            ).select_related("license_category"),
            to_attr="prefetched_active_vehicles",
        ),
        Prefetch(
            "reviews",
            queryset=SchoolReview.objects.filter(
                status=SchoolReviewStatus.PUBLIC,
            )
            .select_related("category")
            .order_by("-date", "-id")[:5],
            to_attr="prefetched_public_reviews",
        ),
    )


def get_public_school_search_page(*, query_params, user, offset, limit):
    filters = get_public_school_search_filters(query_params)

    offers_queryset = active_course_offers()
    if filters.category:
        offers_queryset = offers_queryset.filter(category__code=filters.category)
    offers_queryset = apply_course_offer_filters(offers_queryset, filters.course)

    schools = annotate_public_review_stats(
        annotate_practical_exam_pass_rate(
            DrivingSchool.objects.filter(
                is_active=True,
                course_offers__in=offers_queryset,
            ).distinct()
        )
    )
    schools = apply_school_filters(schools, filters.school)

    if filters.query:
        schools = schools.filter(
            Q(name__icontains=filters.query)
            | Q(description__icontains=filters.query)
            | Q(city__icontains=filters.query)
            | Q(street__icontains=filters.query)
        )

    if filters.city_slug:
        schools = schools.filter(city__in=_city_names_for_slug(filters.city_slug))
    elif filters.city:
        schools = schools.filter(city__icontains=filters.city)

    offers_with_details = _offers_with_prefetched_details(
        offers_queryset.order_by("category__display_order", "base_price")
    )

    schools = schools.prefetch_related(
        Prefetch(
            "course_offers",
            queryset=offers_with_details,
            to_attr="prefetched_active_offers",
        )
    ).order_by("name")

    items, location_widened = apply_location_filter(schools, filters.location)
    items = apply_available_now_filter(
        items,
        user,
        enabled=filters.course.available_now,
    )
    items = apply_min_pass_rate_filter(
        items,
        filters.school.min_pass_rate,
    )
    sorted_items = sort_public_school_items(items, filters.sort)
    page_items = sorted_items[offset : offset + limit]

    # Attached after slicing: availability costs two queries for whichever
    # schools this page shows, not for every school the filters matched.
    nearest = get_nearest_availability_by_school(page_items)
    for school in page_items:
        school.nearest_availability = nearest.get(school.id)

    # Seat counts are attached the same way and for the same reason. They used
    # to be an annotation on the offers queryset, which the tenant floor turned
    # into a constant zero, so "N places left" claimed every seat was free.
    attach_taken_seats(
        [
            offer
            for school in page_items
            for offer in getattr(school, "prefetched_active_offers", [])
        ]
    )

    return PublicSchoolSearchPage(
        items=page_items,
        total_count=len(sorted_items),
        # Only honest if something survived the later filters: a radius widened
        # into a list that a pass-rate filter then emptied is an empty list
        # again, and saying "we widened the search" over nothing is noise.
        location_widened=location_widened and bool(sorted_items),
    )
