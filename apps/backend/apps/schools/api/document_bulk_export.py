from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicUserRateThrottle, UserScopedRateThrottle

from ..serializers.document_bulk_export import BulkExportQuerySerializer, BulkExportSerializer
from ..services.document_bulk_export import build_bulk_document_export
from .memberships import get_school_student_membership


@extend_schema(responses=BulkExportSerializer)
class SchoolDocumentBulkExportView(APIView):
    """Documents for a whole selection of courses at once.

    The same membership check and per-document permissions as the single-course package: bulk is a faster way to ask, never a way around the answer.
    """

    # Measured at p50 763 ms over the whole roster, five times the student list
    # on the same data (docs/development/rate-limiting.md). The global ceiling
    # alone would let one account order about five minutes of server work per
    # minute of clock. Both classes on purpose: `throttle_classes` replaces the
    # defaults, and the burst ceiling has to survive the narrower budget.
    throttle_classes = (UserScopedRateThrottle, AtomicUserRateThrottle)
    throttle_scope = "document_bulk_export"

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        query = BulkExportQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)

        payload = build_bulk_document_export(
            membership,
            closed_from=query.validated_data.get("closedFrom"),
            closed_to=query.validated_data.get("closedTo"),
            instructor_uuid=query.validated_data.get("instructorUuid"),
            only_closed=query.validated_data["onlyClosed"],
            ready_only=query.validated_data["readyOnly"],
            preview=query.validated_data["preview"],
        )
        return Response(BulkExportSerializer(payload).data)


@extend_schema(responses=BulkExportSerializer)
class SchoolDocumentBulkDownloadView(APIView):
    """The same selection with its documents, for the web to print and pack.

    Printing costs seconds a course where the preview costs a second in total,
    so the download has a smaller ceiling and a budget of its own.
    """

    throttle_classes = (UserScopedRateThrottle, AtomicUserRateThrottle)
    throttle_scope = "document_bulk_download"

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        query = BulkExportQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)

        payload = build_bulk_document_export(
            membership,
            closed_from=query.validated_data.get("closedFrom"),
            closed_to=query.validated_data.get("closedTo"),
            instructor_uuid=query.validated_data.get("instructorUuid"),
            only_closed=query.validated_data["onlyClosed"],
            ready_only=query.validated_data["readyOnly"],
            download=True,
        )
        return Response(BulkExportSerializer(payload).data)
