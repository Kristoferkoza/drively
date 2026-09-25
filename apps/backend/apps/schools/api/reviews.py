from django.db import transaction
from django.db.models import Avg
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db_scope import set_current_user
from apps.common.query_serializers import read_query

from ..models import SchoolReviewStatus
from ..selectors.reviews import (
    filter_reviews,
    get_review_rating_and_category_counts,
    get_school_reviews,
    lock_own_enrollment_for_review,
    sort_reviews,
)
from ..serializers.queries import ReviewListQuerySerializer
from ..serializers.reviews import (
    CourseReviewCreateSerializer,
    SchoolReviewListResponseSerializer,
    SchoolReviewSerializer,
)
from .memberships import get_staff_membership_with_capabilities


def get_school_review_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("reviews:view",),
        "Nie masz uprawnień do przeglądania opinii tej szkoły.",
    )


def get_school_review_queryset(school):
    return get_school_reviews(school)


def get_review_status_filter(value):
    normalized = (value or "").strip().lower()
    if normalized in {"public", "visible", "published"}:
        return SchoolReviewStatus.PUBLIC
    if normalized in {"hidden", "private"}:
        return SchoolReviewStatus.HIDDEN
    if normalized in {"pending", "waiting"}:
        return SchoolReviewStatus.PENDING
    return None


def build_review_summary(queryset):
    public_queryset = queryset.filter(status=SchoolReviewStatus.PUBLIC)
    average = public_queryset.aggregate(average=Avg("rating"))["average"] or 0

    return {
        "averageRating": round(float(average), 2),
        "allCount": queryset.count(),
        "publicCount": public_queryset.count(),
        "hiddenCount": queryset.filter(status=SchoolReviewStatus.HIDDEN).count(),
        "pendingCount": queryset.filter(status=SchoolReviewStatus.PENDING).count(),
        **get_review_rating_and_category_counts(queryset),
    }


def apply_review_filters(queryset, params):
    queryset = filter_reviews(queryset, params)
    status_filter = get_review_status_filter(params.get("status") or "")
    if status_filter is not None:
        queryset = queryset.filter(status=status_filter)
    return queryset


@extend_schema(responses=SchoolReviewListResponseSerializer)
class SchoolReviewListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_review_membership(request.user, school_uuid)
        query = read_query(ReviewListQuerySerializer, request)
        base_queryset = get_school_review_queryset(membership.school)
        filtered_queryset = apply_review_filters(base_queryset, query)
        sorted_queryset = sort_reviews(filtered_queryset, query.get("sortBy"))
        total_count = sorted_queryset.count()
        offset, limit = query["offset"], query["limit"]
        items = list(sorted_queryset[offset : offset + limit])

        serializer = SchoolReviewListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": build_review_summary(base_queryset),
            }
        )
        return Response(serializer.data)


@extend_schema(request=CourseReviewCreateSerializer, responses={201: SchoolReviewSerializer})
class MyCourseReviewCreateView(APIView):

    @transaction.atomic
    def post(self, request, course_uuid):
        # The scope is declared here rather than reused from the active-course
        # helper: a finished course is the normal thing to review.
        set_current_user(request.user.pk)
        enrollment = get_object_or_404(
            lock_own_enrollment_for_review(),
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
