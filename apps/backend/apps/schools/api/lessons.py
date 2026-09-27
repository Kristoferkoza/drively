from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..selectors.lessons import (
    apply_instructor_lesson_scope,
    apply_school_lesson_filters,
    get_driving_lesson_queryset,
)
from ..serializers.lessons import (
    DrivingLessonBackdatedCreateSerializer,
    DrivingLessonCancelSerializer,
    DrivingLessonCompleteSerializer,
    DrivingLessonNoShowSerializer,
    DrivingLessonSerializer,
    DrivingLessonWriteSerializer,
    SchoolDrivingLessonListResponseSerializer,
)
from ..serializers.queries import (
    LessonOptionsQuerySerializer,
    SchoolLessonListQuerySerializer,
)
from ..serializers.schedule_responses import SchoolLessonOptionsSerializer
from ..services.lesson_completion import (
    complete_school_driving_lesson,
    mark_school_driving_lesson_no_show,
)
from ..services.lesson_mutations import (
    cancel_school_driving_lesson,
    create_school_driving_lesson,
    record_backdated_school_driving_lesson,
    reschedule_school_driving_lesson,
)
from ..services.lesson_options import build_school_driving_lesson_options
from ..services.lessons import (
    build_lesson_serializer_context,
    expire_unconfirmed_lesson_proposals,
)
from .memberships import (
    get_school_lesson_management_membership,
    get_school_lesson_membership,
)


@extend_schema(responses=SchoolLessonOptionsSerializer)
class SchoolDrivingLessonOptionsView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        return Response(
            build_school_driving_lesson_options(
                membership,
                category=read_query(LessonOptionsQuerySerializer, request).get("category"),
            )
        )


@extend_schema_view(
    get=extend_schema(
        operation_id="v1_schools_memberships_lessons_list",
        responses=SchoolDrivingLessonListResponseSerializer,
    ),
    post=extend_schema(
        request=DrivingLessonWriteSerializer, responses={201: DrivingLessonSerializer}
    ),
)
class SchoolDrivingLessonListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        expire_unconfirmed_lesson_proposals()
        queryset = (
            get_driving_lesson_queryset()
            .filter(school=membership.school)
            .order_by("starts_at", "id")
        )
        # Scope to own lessons before search, so a teach-only member never
        # PII-searches students of lessons they do not teach.
        queryset = apply_instructor_lesson_scope(queryset, membership)
        query = read_query(SchoolLessonListQuerySerializer, request)
        queryset = apply_school_lesson_filters(queryset, query)

        total_count = queryset.count()
        offset, limit = query["offset"], query["limit"]
        lessons = list(queryset[offset : offset + limit])

        serializer = SchoolDrivingLessonListResponseSerializer(
            {
                "items": lessons,
                "totalCount": total_count,
            },
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = create_school_driving_lesson(
            membership=membership,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request=DrivingLessonBackdatedCreateSerializer, responses={201: DrivingLessonSerializer}
)
class SchoolDrivingLessonBackdatedCreateView(APIView):
    """Record a lesson that already happened but was never entered.

    Gated like ordinary lesson creation, so this reaches exactly who could already plan one.
    """

    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonBackdatedCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson, _official_entry = record_backdated_school_driving_lesson(
            membership=membership,
            data=serializer.validated_data,
            recorded_by=request.user,
            completion_note=serializer.validated_data.get("completionNote", ""),
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    get=extend_schema(responses=DrivingLessonSerializer),
    patch=extend_schema(request=DrivingLessonWriteSerializer, responses=DrivingLessonSerializer),
)
class SchoolDrivingLessonDetailView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        # Same scope as the list, because the payload carries student contact
        # data, and out of scope is 404: a colleague's lesson is not confirmed.
        queryset = apply_instructor_lesson_scope(
            get_driving_lesson_queryset().filter(school=membership.school),
            membership,
        )
        lesson = get_object_or_404(queryset, uuid=lesson_uuid)

        serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        lesson = reschedule_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema(request=DrivingLessonCancelSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonCancelView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = cancel_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            reason=serializer.validated_data["reason"],
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema(request=DrivingLessonCompleteSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonCompleteView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        # Closing is the instructor's own job, so the coarse gate is `lessons:view`
        # and the real check is per object. Gating the route on `lessons:manage`
        # locked out the role the settlements tab is documented for.
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = complete_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            completed_by=request.user,
            completion_note=serializer.validated_data.get("completionNote", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema(request=DrivingLessonNoShowSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonNoShowView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        # Same reasoning as completion: the instructor standing at the meeting
        # point is the one who knows nobody came. `mark_school_driving_lesson_no_show`
        # keeps the per-object check.
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonNoShowSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = mark_school_driving_lesson_no_show(
            membership=membership,
            lesson_uuid=lesson_uuid,
            marked_by=request.user,
            note=serializer.validated_data.get("note", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)
