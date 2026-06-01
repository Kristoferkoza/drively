from django.db.models import Avg, Count, Min, Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import DrivingSchool, SchoolReviewStatus
from ..selectors.course_offers import active_course_offers
from ..serializers import (
    DrivingSchoolSearchResponseSerializer,
    PublicCourseOfferDetailSerializer,
    PublicDrivingSchoolDetailSerializer,
    PublicReviewListResponseSerializer,
)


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

        offers_queryset = active_course_offers()
        if category:
            offers_queryset = offers_queryset.filter(category__code=category)

        schools = DrivingSchool.objects.filter(
            is_active=True,
            course_offers__in=offers_queryset,
        ).distinct()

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
        )

        if sort == "price":
            schools = schools.annotate(
                min_price=Min("course_offers__base_price")
            ).order_by("min_price", "name")
        elif sort == "pass_rate":
            schools = schools.order_by("-pass_rate", "name")
        else:
            schools = schools.order_by("-rating", "name")

        total_count = schools.count()
        items = list(schools[offset : offset + limit])
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
            }
        )
        return Response(serializer.data)


class PublicDrivingSchoolDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return DrivingSchool.objects.filter(is_active=True).prefetch_related(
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
