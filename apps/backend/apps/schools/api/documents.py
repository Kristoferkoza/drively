from django.db import transaction
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.image_uploads import validate_content_length
from apps.common.query_serializers import read_query
from apps.common.throttling import UserScopedRateThrottle

from ..selectors.documents import (
    apply_school_document_filters,
    get_course_document_attachments,
    get_document_counts,
    get_enrollment_course_documents,
    get_school_course_document_queryset,
    get_scoped_course_documents,
    lock_enrollment_course_document,
    lock_scoped_course_document,
)
from ..selectors.students import get_user_course_enrollments
from ..serializers.documents.read import (
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
)
from ..serializers.documents.write import (
    MAX_DOCUMENT_UPLOAD_SIZE,
    CourseDocumentUpdateSerializer,
    CourseDocumentUploadSerializer,
)
from ..serializers.queries import CourseDocumentListQuerySerializer
from ..services.documents import remove_course_document_attachment
from ..services.readiness import get_required_course_document_types_for
from ..throttling import SchoolUserScopedRateThrottle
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
    parser_classes = (MultiPartParser, FormParser)
    # cap document uploads per staff member (and school) so a compromised
    # or scripted account cannot flood storage. Rate lives in DEFAULT_THROTTLE_RATES.
    throttle_classes = (SchoolUserScopedRateThrottle,)
    throttle_scope = "document_upload"

    @transaction.atomic
    def post(self, request, school_uuid, document_uuid):
        # From the header, before the multipart body is parsed into a temporary file.
        validate_content_length(
            request, MAX_DOCUMENT_UPLOAD_SIZE, field="file", code="file_too_large"
        )
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            lock_scoped_course_document(membership),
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
    parser_classes = (MultiPartParser, FormParser)
    # cap document uploads per student so an account cannot flood storage.
    throttle_classes = (UserScopedRateThrottle,)
    throttle_scope = "document_upload"

    @transaction.atomic
    def post(self, request, course_uuid, document_uuid):
        validate_content_length(
            request, MAX_DOCUMENT_UPLOAD_SIZE, field="file", code="file_too_large"
        )
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        document = get_object_or_404(
            lock_enrollment_course_document(enrollment),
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


def _attachment_response(attachment):
    """Stream one stored attachment back to a caller that proved its permission.

    ``as_attachment=False`` opens the scan in the tab the office just clicked, and the browser gets the uploader's name rather than the random one on disk.
    """

    return FileResponse(
        attachment.file.open("rb"),
        as_attachment=False,
        filename=attachment.original_filename or "dokument",
        content_type=attachment.content_type or "application/octet-stream",
    )


@extend_schema_view(
    get=extend_schema(responses={(200, "application/octet-stream"): OpenApiTypes.BINARY}),
    delete=extend_schema(responses=SchoolCourseDocumentSerializer),
)
class SchoolCourseDocumentAttachmentDetailView(APIView):
    """A school employee reads or removes a scan belonging to one of their students.

    ``GET`` takes ``documents:view`` like the list this link comes from, ``DELETE`` the stronger ``documents:manage``, and both narrow through ``get_scoped_enrollment_ids`` so a branch-scoped member cannot irreversibly delete another branch's scan.
    """

    # same abuse/storage-exhaustion guard as upload, mirrored for the
    # destructive verb - nothing before this stopped a compromised account
    # from scripting its way through every attachment of every student.
    throttle_classes = (SchoolUserScopedRateThrottle,)
    throttle_scope = "document_delete"

    def get(self, request, school_uuid, document_uuid, attachment_uuid):
        # Access resolves exactly like the list this link comes from, not the
        # school's RLS floor, but through the bare scope predicate: a download
        # needs one row, not the list's joins, prefetches and ordering.
        membership = get_school_document_membership(request.user, school_uuid)
        document = get_object_or_404(
            get_scoped_course_documents(membership),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            get_course_document_attachments(document),
            uuid=attachment_uuid,
        )
        return _attachment_response(attachment)

    @transaction.atomic
    def delete(self, request, school_uuid, document_uuid, attachment_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            lock_scoped_course_document(membership),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            get_course_document_attachments(document),
            uuid=attachment_uuid,
        )
        remove_course_document_attachment(attachment=attachment)
        document.refresh_from_db()
        response_serializer = SchoolCourseDocumentSerializer(
            document,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(responses={(200, "application/octet-stream"): OpenApiTypes.BINARY})
class MyCourseDocumentAttachmentDownloadView(APIView):
    """A student reads a scan of their own document.

    Scoped by the enrollment rather than by a capability, so only a course this account is enrolled in is reachable.
    """

    def get(self, request, course_uuid, document_uuid, attachment_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        document = get_object_or_404(
            get_enrollment_course_documents(enrollment),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            get_course_document_attachments(document),
            uuid=attachment_uuid,
        )
        return _attachment_response(attachment)
