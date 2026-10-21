from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db_scope import set_current_user
from apps.common.query_serializers import read_query

from ..selectors.reviews import (
    filter_school_reviews,
    get_school_review_summary,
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


@extend_schema(responses=SchoolReviewListResponseSerializer)
class SchoolReviewListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_review_membership(request.user, school_uuid)
        query = read_query(ReviewListQuerySerializer, request)
        base_queryset = get_school_reviews(membership.school)
        filtered_queryset = filter_school_reviews(base_queryset, query)
        sorted_queryset = sort_reviews(filtered_queryset, query.get("sortBy"))
        total_count = sorted_queryset.count()
        offset, limit = query["offset"], query["limit"]
        items = list(sorted_queryset[offset : offset + limit])

        serializer = SchoolReviewListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": get_school_review_summary(base_queryset),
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
