from django.db import transaction
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.common.throttling import UserScopedRateThrottle

from ..models import CourseDocument, CourseDocumentAttachment
from ..selectors.documents import (
    apply_school_document_filters,
    get_document_counts,
    get_school_course_document_queryset,
)
from ..selectors.students import get_scoped_enrollment_ids, get_user_course_enrollments
from ..serializers.documents.read import (
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
)
from ..serializers.documents.write import (
    CourseDocumentUpdateSerializer,
    CourseDocumentUploadSerializer,
)
from ..services.documents import remove_course_document_attachment
from ..services.readiness import get_required_course_document_types
from ..throttling import SchoolUserScopedRateThrottle
from .memberships import (
    get_school_document_management_membership,
    get_school_document_membership,
)


@extend_schema(responses=SchoolCourseDocumentListResponseSerializer)
class SchoolCourseDocumentListView(APIView):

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
            .prefetch_related("attachments__uploaded_by")
            .filter(enrollment__in=get_scoped_enrollment_ids(membership)),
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
            .prefetch_related("attachments__uploaded_by")
            .filter(enrollment__in=get_scoped_enrollment_ids(membership)),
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


def _attachment_response(attachment):
    """Stream one stored attachment back to a caller that proved its permission.

    ``as_attachment=False`` so a scan opens in the browser tab the office just
    clicked, which is what the previous ``/media/`` link did; the difference is
    that reaching this line means a membership or an ownership check passed.
    The stored name is never echoed - the browser gets the name the uploader
    used, and the random 32-hex on disk stays an implementation detail.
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

    ``GET`` is gated by ``documents:view``, the same capability as the list this
    link comes from. Before 2026-08-08 the API answered with a ``/media/...``
    address that Django's static handler served to anybody who had the string -
    no header, no cookie - so the gate existed on the list and not on the file
    it pointed at.

    ``DELETE`` needs the stronger ``documents:manage`` capability, the same one
    that gates upload and status changes: a scan uploaded to the wrong
    student's document (two students sharing a surname is routine for an
    office) used to have no way out of the product at all except the 24-month
    retention sweep (QA-WEB-030). Scoped by ``get_scoped_enrollment_ids``, the
    same predicate ``GET`` already uses, rather than the school-wide floor
    PATCH and upload still use: ``documents:manage`` alone already reads as
    "office" for object scope, so this changes nothing for a membership with
    ``all_branches=True`` (the default). What it does close (IDENT-02) is the
    narrower, real case: an office member explicitly scoped to specific
    branches could otherwise irreversibly delete a scan belonging to a
    student of a branch they were never granted, a school-wide predicate has
    no idea branches exist.
    """

    # SEC-02: same abuse/storage-exhaustion guard as upload, mirrored for the
    # destructive verb - nothing before this stopped a compromised account
    # from scripting its way through every attachment of every student.
    throttle_classes = (SchoolUserScopedRateThrottle,)
    throttle_scope = "document_delete"

    def get(self, request, school_uuid, document_uuid, attachment_uuid):
        # QA-SEC-001: this download must resolve access exactly like the list
        # this link comes from, not just the school's RLS floor, or a staff
        # member reaches a document their membership cannot see on any screen.
        # The bare scope predicate, not get_school_course_document_queryset:
        # that helper also calls ensure_school_course_documents, which walks
        # every enrollment of the school to backfill missing placeholder rows
        # and is wasted work on a single-document download.
        membership = get_school_document_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.filter(enrollment__in=get_scoped_enrollment_ids(membership)),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            CourseDocumentAttachment.objects.filter(document=document),
            uuid=attachment_uuid,
        )
        return _attachment_response(attachment)

    @transaction.atomic
    def delete(self, request, school_uuid, document_uuid, attachment_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.select_for_update(of=("self",))
            .select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
            )
            .prefetch_related("attachments__uploaded_by")
            .filter(enrollment__in=get_scoped_enrollment_ids(membership)),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            CourseDocumentAttachment.objects.filter(document=document),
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

    Scoped by the enrollment rather than by a capability: the only documents
    reachable here are the ones on a course this account is enrolled in.
    """

    def get(self, request, course_uuid, document_uuid, attachment_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        document = get_object_or_404(
            CourseDocument.objects.filter(enrollment=enrollment),
            uuid=document_uuid,
        )
        attachment = get_object_or_404(
            CourseDocumentAttachment.objects.filter(document=document),
            uuid=attachment_uuid,
        )
        return _attachment_response(attachment)
