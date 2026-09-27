from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import PagedQuerySerializer, read_query

from ..serializers.lesson_documentation_amendments import (
    LessonEntryAmendmentCreateSerializer,
    LessonEntryAmendmentListSerializer,
    LessonEntryAmendmentResolutionSerializer,
    LessonEntryAmendmentSerializer,
)
from ..services.lesson_documentation import (
    approve_lesson_entry_amendment,
    get_lesson_entry_amendment_fields,
    get_lesson_entry_amendments_queryset,
    get_lesson_status_amendment_options,
    reject_lesson_entry_amendment,
    request_lesson_entry_amendment,
)
from .memberships import (
    get_school_lesson_documentation_membership,
)


@extend_schema_view(
    get=extend_schema(responses=LessonEntryAmendmentListSerializer),
    post=extend_schema(
        request=LessonEntryAmendmentCreateSerializer,
        responses={201: LessonEntryAmendmentSerializer},
    ),
)
class SchoolDrivingLessonDocumentationAmendmentView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        lesson, queryset = get_lesson_entry_amendments_queryset(
            membership=membership,
            lesson_uuid=lesson_uuid,
        )
        total_count = queryset.count()
        query = read_query(PagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
        amendments = list(queryset[offset : offset + limit])
        serializer = LessonEntryAmendmentListSerializer(
            {
                "items": amendments,
                "totalCount": total_count,
                # The map the POST validates against, so the form cannot offer a
                # field the write refuses; `status` drops out with no target.
                "fields": {
                    field_name: label
                    for field_name, (
                        _model_field,
                        label,
                    ) in get_lesson_entry_amendment_fields(lesson=lesson).items()
                },
                "statusOptions": [
                    {"status": target_status, "label": label}
                    for target_status, label in get_lesson_status_amendment_options(
                        lesson.status
                    ).items()
                ],
            },
            context={"request": request},
        )
        return Response(serializer.data)

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonEntryAmendmentCreateSerializer(
            data=request.data,
            context={"allowed_fields": get_lesson_entry_amendment_fields()},
        )
        serializer.is_valid(raise_exception=True)
        amendment = request_lesson_entry_amendment(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            requested_by=request.user,
        )
        response_serializer = LessonEntryAmendmentSerializer(
            amendment,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


def _resolve_amendment(resolve, request, school_uuid, lesson_uuid, amendment_uuid):
    membership = get_school_lesson_documentation_membership(request.user, school_uuid)
    serializer = LessonEntryAmendmentResolutionSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    amendment = resolve(
        membership=membership,
        lesson_uuid=lesson_uuid,
        amendment_uuid=amendment_uuid,
        data=serializer.validated_data,
        resolved_by=request.user,
    )
    response_serializer = LessonEntryAmendmentSerializer(
        amendment,
        context={"request": request},
    )
    return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    request=LessonEntryAmendmentResolutionSerializer,
    responses=LessonEntryAmendmentSerializer,
)
class SchoolDrivingLessonDocumentationAmendmentApproveView(APIView):

    def post(self, request, school_uuid, lesson_uuid, amendment_uuid):
        return _resolve_amendment(
            approve_lesson_entry_amendment, request, school_uuid, lesson_uuid, amendment_uuid
        )


@extend_schema(
    request=LessonEntryAmendmentResolutionSerializer,
    responses=LessonEntryAmendmentSerializer,
)
class SchoolDrivingLessonDocumentationAmendmentRejectView(APIView):

    def post(self, request, school_uuid, lesson_uuid, amendment_uuid):
        return _resolve_amendment(
            reject_lesson_entry_amendment, request, school_uuid, lesson_uuid, amendment_uuid
        )
