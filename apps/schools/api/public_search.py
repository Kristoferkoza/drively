from math import atan2, cos, radians, sin, sqrt

from django.db.models import Avg, Count, Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import DrivingSchool, SchoolReviewStatus
from ..selectors.course_offers import active_course_offers
from ..selectors.pass_rate import (
    annotate_practical_exam_pass_rate,
    get_school_practical_exam_pass_rate,
)
from ..serializers import (
    DrivingSchoolSearchResponseSerializer,
    PublicCourseOfferDetailSerializer,
    PublicDrivingSchoolDetailSerializer,
    PublicReviewListResponseSerializer,
    build_eligibility,
    timezone,
)


PUBLIC_SCHOOL_SORT_VALUES = {"rating", "price", "pass_rate", "distance"}


def parse_coordinate(value, *, minimum, maximum):
    try:
        coordinate = float(value)
    except (TypeError, ValueError):
        return None

    if coordinate < minimum or coordinate > maximum:
        return None
    return coordinate


def parse_positive_float(value):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None

    if number <= 0:
        return None
    return number


def parse_positive_int(value):
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None

    if number < 0:
        return None
    return number


def parse_rating(value):
    try:
        rating = float(value)
    except (TypeError, ValueError):
        return None

    if rating < 0 or rating > 5:
        return None
    return rating


def parse_percentage(value):
    try:
        percentage = int(value)
    except (TypeError, ValueError):
        return None

    if percentage < 0 or percentage > 100:
        return None
    return percentage


def parse_boolean(value):
    return value == "true"


def calculate_distance_km(origin_latitude, origin_longitude, school):
    if not school.has_location:
        return None

    earth_radius_km = 6371
    school_latitude = float(school.latitude)
    school_longitude = float(school.longitude)
    latitude_delta = radians(school_latitude - origin_latitude)
    longitude_delta = radians(school_longitude - origin_longitude)
    origin_latitude_rad = radians(origin_latitude)
    school_latitude_rad = radians(school_latitude)

    haversine = (
        sin(latitude_delta / 2) ** 2
        + cos(origin_latitude_rad)
        * cos(school_latitude_rad)
        * sin(longitude_delta / 2) ** 2
    )
    haversine = min(1, max(0, haversine))
    central_angle = 2 * atan2(sqrt(haversine), sqrt(1 - haversine))
    return earth_radius_km * central_angle


def get_location_filter(request):
    latitude = parse_coordinate(
        request.query_params.get("latitude"),
        minimum=-90,
        maximum=90,
    )
    longitude = parse_coordinate(
        request.query_params.get("longitude"),
        minimum=-180,
        maximum=180,
    )

    if latitude is None or longitude is None:
        return None

    return {
        "latitude": latitude,
        "longitude": longitude,
        "radius_km": parse_positive_float(request.query_params.get("radiusKm")),
    }


def get_course_filters(request):
    return {
        "min_price": parse_positive_int(request.query_params.get("cenaOd")),
        "max_price": parse_positive_int(request.query_params.get("cenaDo")),
        "installments_available": parse_boolean(request.query_params.get("raty")),
        "min_practice_hours": parse_positive_int(
            request.query_params.get("minGodzinPraktyki")
        ),
        "available_now": parse_boolean(request.query_params.get("dostepneTeraz")),
    }


def get_school_filters(request):
    return {
        "min_rating": parse_rating(request.query_params.get("minOcena")),
        "min_pass_rate": parse_percentage(request.query_params.get("minZdawalnosc")),
        "verified_only": parse_boolean(request.query_params.get("tylkoZweryfikowane")),
    }


def apply_course_offer_filters(offers_queryset, course_filters):
    if course_filters["min_price"] is not None:
        offers_queryset = offers_queryset.filter(
            base_price__gte=course_filters["min_price"]
        )
    if course_filters["max_price"] is not None:
        offers_queryset = offers_queryset.filter(
            base_price__lte=course_filters["max_price"]
        )
    if course_filters["installments_available"]:
        offers_queryset = offers_queryset.filter(installments_available=True)
    if course_filters["min_practice_hours"] is not None:
        offers_queryset = offers_queryset.filter(
            practice_hours__gte=course_filters["min_practice_hours"]
        )
    return offers_queryset


def apply_school_filters(schools_queryset, school_filters):
    if school_filters["min_rating"] is not None:
        schools_queryset = schools_queryset.filter(
            rating__gte=school_filters["min_rating"]
        )
    if school_filters["verified_only"]:
        schools_queryset = schools_queryset.filter(is_registry_verified=True)
    return schools_queryset


def apply_location_filter(schools, location_filter):
    if location_filter is None:
        return list(schools)

    schools_with_location = schools.exclude(latitude__isnull=True).exclude(
        longitude__isnull=True,
    )
    items = []
    for school in schools_with_location:
        distance_km = calculate_distance_km(
            location_filter["latitude"],
            location_filter["longitude"],
            school,
        )
        if distance_km is None:
            continue
        if (
            location_filter["radius_km"] is not None
            and distance_km > location_filter["radius_km"]
        ):
            continue
        school.distance_km = distance_km
        items.append(school)

    return items


def get_school_course_offers(school):
    return list(getattr(school, "prefetched_active_offers", []))


def can_user_start_course(request, category):
    birth_date = (
        request.user.birth_date if request and request.user.is_authenticated else None
    )
    eligibility = build_eligibility(
        category,
        birth_date,
        today=timezone.localdate(),
    )
    return eligibility["canStartCourse"]


def apply_available_now_filter(items, request, *, enabled):
    if not enabled:
        return items

    available_items = []
    for school in items:
        available_offers = [
            offer
            for offer in get_school_course_offers(school)
            if can_user_start_course(request, offer.category)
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
    if min_pass_rate is None:
        return items
    return [
        school
        for school in items
        if get_school_practical_exam_pass_rate(school) >= min_pass_rate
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
        return sorted(
            items,
            key=lambda school: (
                -get_school_practical_exam_pass_rate(school),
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


class PublicDrivingSchoolSearchView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        category = request.query_params.get("category") or request.query_params.get(
            "kategoria"
        )
        query = (
            request.query_params.get("query")
            or request.query_params.get("q")
            or request.query_params.get("nazwa")
        )
        city = request.query_params.get("city") or request.query_params.get("miasto")
        sort = (
            request.query_params.get("sort")
            or request.query_params.get("sortowanie")
            or "rating"
        )
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        location_filter = get_location_filter(request)
        course_filters = get_course_filters(request)
        school_filters = get_school_filters(request)

        offers_queryset = active_course_offers()
        if category:
            offers_queryset = offers_queryset.filter(category__code=category)
        offers_queryset = apply_course_offer_filters(offers_queryset, course_filters)

        schools = annotate_practical_exam_pass_rate(
            DrivingSchool.objects.filter(
                is_active=True,
                course_offers__in=offers_queryset,
            ).distinct()
        )
        schools = apply_school_filters(schools, school_filters)

        if query:
            schools = schools.filter(
                Q(name__icontains=query)
                | Q(description__icontains=query)
                | Q(city__icontains=query)
                | Q(street__icontains=query)
            )

        if city:
            schools = schools.filter(city__icontains=city)

        schools = schools.prefetch_related(
            Prefetch(
                "course_offers",
                queryset=offers_queryset.order_by(
                    "category__display_order", "base_price"
                ),
                to_attr="prefetched_active_offers",
            )
        ).order_by("name")

        items = apply_location_filter(schools, location_filter)
        items = apply_available_now_filter(
            items,
            request,
            enabled=course_filters["available_now"],
        )
        items = apply_min_pass_rate_filter(
            items,
            school_filters["min_pass_rate"],
        )
        sorted_items = sort_public_school_items(items, sort)
        total_count = len(sorted_items)
        page_items = sorted_items[offset : offset + limit]
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": page_items,
                "totalCount": total_count,
            },
            context={"request": request},
        )
        return Response(serializer.data)


class PublicDrivingSchoolDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return annotate_practical_exam_pass_rate(
            DrivingSchool.objects.filter(is_active=True)
        ).prefetch_related(
            "course_offers__category",
            "instructors",
            "vehicles__license_category",
            "reviews__category",
        )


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


def apply_public_review_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(author_name__icontains=search) | Q(comment__icontains=search)
        )

    rating_filter = parse_public_review_rating_filter(
        request.query_params.get("rating") or request.query_params.get("ocena")
    )
    if rating_filter is not None:
        queryset = queryset.filter(rating=rating_filter)

    category = (
        request.query_params.get("category")
        or request.query_params.get("kategoria")
        or ""
    ).strip()
    if category:
        queryset = queryset.filter(category__code__iexact=category)

    return queryset


def apply_public_review_sorting(queryset, request):
    sort_by = request.query_params.get("sortBy") or request.query_params.get(
        "sortowanie"
    )
    if sort_by == "date-asc":
        return queryset.order_by("date", "id")
    if sort_by == "rating-desc":
        return queryset.order_by("-rating", "-date", "-id")
    if sort_by == "rating-asc":
        return queryset.order_by("rating", "-date", "-id")
    return queryset.order_by("-date", "-id")


class PublicDrivingSchoolReviewListView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request, school_uuid):
        school = get_object_or_404(DrivingSchool, uuid=school_uuid, is_active=True)
        base_queryset = school.reviews.filter(
            status=SchoolReviewStatus.PUBLIC,
        ).select_related("category")
        filtered_queryset = apply_public_review_filters(base_queryset, request)
        sorted_queryset = apply_public_review_sorting(filtered_queryset, request)
        total_count = sorted_queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(sorted_queryset[offset : offset + limit])

        serializer = PublicReviewListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": build_public_review_summary(base_queryset),
            }
        )
        return Response(serializer.data)


class PublicCourseOfferDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCourseOfferDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return active_course_offers().prefetch_related(
            "extras",
            "school__instructors",
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context
