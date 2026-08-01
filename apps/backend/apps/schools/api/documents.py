from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.common.throttling import UserScopedRateThrottle

from ..models import CourseDocument
from ..selectors.documents import (
    apply_school_document_filters,
    get_document_counts,
    get_school_course_document_queryset,
)
from ..selectors.students import get_user_course_enrollments
from ..serializers.documents.read import (
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
)
from ..serializers.documents.write import (
    CourseDocumentUpdateSerializer,
    CourseDocumentUploadSerializer,
)
from ..services.readiness import get_required_course_document_types
from ..throttling import SchoolUserScopedRateThrottle
from .memberships import (
    get_school_document_management_membership,
    get_school_document_membership,
)


@extend_schema(responses=SchoolCourseDocumentListResponseSerializer)
class SchoolCourseDocumentListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        base_queryset = get_school_course_document_queryset(membership)
        queryset = apply_school_document_filters(base_queryset, request)
        missing_count, needs_correction_count, accepted_count = get_document_counts(queryset)

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=20)
        items = list(queryset[offset : offset + limit])
        required_types_by_enrollment = {
            document.enrollment_id: get_required_course_document_types(document.enrollment)
            for document in items
        }
        serializer = SchoolCourseDocumentListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "missingCount": missing_count,
                "needsCorrectionCount": needs_correction_count,
                "acceptedCount": accepted_count,
            },
            context={
                "request": request,
                "required_types_by_enrollment": required_types_by_enrollment,
            },
        )
        return Response(serializer.data)


@extend_schema(request=CourseDocumentUpdateSerializer, responses=SchoolCourseDocumentSerializer)
class SchoolCourseDocumentDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, document_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.select_for_update(of=("self",))
            .select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
            )
            .prefetch_related("attachments__uploaded_by"),
            enrollment__school=membership.school,
            uuid=document_uuid,
        )
        serializer = CourseDocumentUpdateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        document = serializer.update(document, serializer.validated_data)
        response_serializer = SchoolCourseDocumentSerializer(
            document,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(
    request={"multipart/form-data": CourseDocumentUploadSerializer},
    responses=SchoolCourseDocumentSerializer,
)
class SchoolCourseDocumentUploadView(APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)
    # SEC-02: cap document uploads per staff member (and school) so a compromised
    # or scripted account cannot flood storage. Rate lives in DEFAULT_THROTTLE_RATES.
    throttle_classes = (SchoolUserScopedRateThrottle,)
    throttle_scope = "document_upload"

    @transaction.atomic
    def post(self, request, school_uuid, document_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.select_for_update(of=("self",))
            .select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
            )
            .prefetch_related("attachments__uploaded_by"),
            enrollment__school=membership.school,
            uuid=document_uuid,
        )
        serializer = CourseDocumentUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(document=document, uploaded_by=request.user)
        document.refresh_from_db()
        response_serializer = SchoolCourseDocumentSerializer(
            document,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request={"multipart/form-data": CourseDocumentUploadSerializer},
    responses=SchoolCourseDocumentSerializer,
)
class MyCourseDocumentUploadView(APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)
    # SEC-02: cap document uploads per student so an account cannot flood storage.
    throttle_classes = (UserScopedRateThrottle,)
    throttle_scope = "document_upload"

    @transaction.atomic
    def post(self, request, course_uuid, document_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        document = get_object_or_404(
            CourseDocument.objects.select_for_update(of=("self",))
            .select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
            )
            .prefetch_related("attachments__uploaded_by"),
            enrollment=enrollment,
            uuid=document_uuid,
        )
        serializer = CourseDocumentUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(document=document, uploaded_by=request.user)
        document.refresh_from_db()
        response_serializer = SchoolCourseDocumentSerializer(
            document,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
