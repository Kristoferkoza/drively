from django.db import transaction
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import CourseEnrollment, SchoolReview, SchoolReviewStatus
from ..permissions import REVIEW_VIEW_PERMISSION_KEYS
from ..serializers.reviews import (
    CourseReviewCreateSerializer,
    SchoolReviewListResponseSerializer,
    SchoolReviewSerializer,
)
from .memberships import get_staff_membership_with_permissions


def get_school_review_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        REVIEW_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania opinii tej szkoły.",
    )


def get_school_review_queryset(school):
    return (
        SchoolReview.objects.filter(school=school)
        .select_related("category", "author", "enrollment")
    )


def get_review_status_filter(value):
    normalized = (value or "").strip().lower()
    if normalized in {"public", "visible", "published"}:
        return SchoolReviewStatus.PUBLIC
    if normalized in {"hidden", "private"}:
        return SchoolReviewStatus.HIDDEN
    if normalized in {"pending", "waiting"}:
        return SchoolReviewStatus.PENDING
    return None


def parse_rating_filter(value):
    try:
        rating = int(value)
    except (TypeError, ValueError):
        return None
    if rating < 1 or rating > 5:
        return None
    return rating


def build_review_summary(queryset):
    public_queryset = queryset.filter(status=SchoolReviewStatus.PUBLIC)
    average = public_queryset.aggregate(average=Avg("rating"))["average"] or 0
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
        "allCount": queryset.count(),
        "publicCount": public_queryset.count(),
        "hiddenCount": queryset.filter(status=SchoolReviewStatus.HIDDEN).count(),
        "pendingCount": queryset.filter(status=SchoolReviewStatus.PENDING).count(),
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


def apply_review_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(author_name__icontains=search) | Q(comment__icontains=search)
        )

    status_filter = get_review_status_filter(
        request.query_params.get("status") or ""
    )
    if status_filter is not None:
        queryset = queryset.filter(status=status_filter)

    rating_filter = parse_rating_filter(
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


def apply_review_sorting(queryset, request):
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


class SchoolReviewListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_review_membership(request.user, school_uuid)
        base_queryset = get_school_review_queryset(membership.school)
        filtered_queryset = apply_review_filters(base_queryset, request)
        sorted_queryset = apply_review_sorting(filtered_queryset, request)
        total_count = sorted_queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(sorted_queryset[offset : offset + limit])

        serializer = SchoolReviewListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": build_review_summary(base_queryset),
            }
        )
        return Response(serializer.data)


class MyCourseReviewCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, course_uuid):
        enrollment = get_object_or_404(
            CourseEnrollment.objects.select_for_update(of=("self",)).select_related(
                "school",
                "course_offer",
                "course_offer__category",
            ),
            user=request.user,
            uuid=course_uuid,
        )
        serializer = CourseReviewCreateSerializer(
            data=request.data,
            context={"request": request, "enrollment": enrollment},
        )
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        return Response(
            SchoolReviewSerializer(review).data,
            status=status.HTTP_201_CREATED,
        )
