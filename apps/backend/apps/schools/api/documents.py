from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import StaleWrite, is_stale_write
from apps.common.query_serializers import read_query

from ..selectors.documents import (
    apply_school_document_filters,
    get_document_counts,
    get_school_course_document_queryset,
    lock_scoped_course_document,
)
from ..serializers.documents.read import (
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
)
from ..serializers.documents.write import CourseDocumentUpdateSerializer
from ..serializers.queries import CourseDocumentListQuerySerializer
from ..services.documents import update_course_document
from ..services.readiness import get_required_course_document_types_for
from .memberships import (
    get_school_document_management_membership,
    get_school_document_membership,
)


@extend_schema(responses=SchoolCourseDocumentListResponseSerializer)
class SchoolCourseDocumentListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        query = read_query(CourseDocumentListQuerySerializer, request)
        base_queryset = get_school_course_document_queryset(membership)
        queryset = apply_school_document_filters(base_queryset, query)
        counts = get_document_counts(queryset)
        offset, limit = query["offset"], query["limit"]
        items = list(queryset[offset : offset + limit])
        required_types_by_enrollment = get_required_course_document_types_for(
            {document.enrollment_id: document.enrollment for document in items}.values()
        )
        serializer = SchoolCourseDocumentListResponseSerializer(
            {
                "items": items,
                "totalCount": counts["total"],
                "missingCount": counts["missing"],
                "toReviewCount": counts["to_review"],
                "needsCorrectionCount": counts["needs_correction"],
                "acceptedCount": counts["accepted"],
            },
            context={
                "request": request,
                "required_types_by_enrollment": required_types_by_enrollment,
            },
        )
        return Response(serializer.data)


@extend_schema(request=CourseDocumentUpdateSerializer, responses=SchoolCourseDocumentSerializer)
class SchoolCourseDocumentDetailView(APIView):

    @transaction.atomic
    def patch(self, request, school_uuid, document_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            lock_scoped_course_document(membership),
            uuid=document_uuid,
        )
        serializer = CourseDocumentUpdateSerializer(document, data=request.data)
        serializer.is_valid(raise_exception=True)
        if is_stale_write(serializer.validated_data.get("expectedUpdatedAt"), document.updated_at):
            raise StaleWrite
        document = update_course_document(
            document, serializer.validated_data, reviewer=request.user
        )
        response_serializer = SchoolCourseDocumentSerializer(
            document,
            context={"request": request},
        )
        return Response(response_serializer.data)
