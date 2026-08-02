from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..serializers.document_bulk_export import BulkExportQuerySerializer, BulkExportSerializer
from ..services.document_bulk_export import build_bulk_document_export
from .memberships import get_school_student_membership


@extend_schema(responses=BulkExportSerializer)
class SchoolDocumentBulkExportView(APIView):
    """Documents for a whole selection of courses at once (L26-DOC-09).

    The same membership check as the single-course package, and the same
    per-document permissions inside it: exporting in bulk is a faster way to ask
    the question, never a way around the answer.
    """

    permission_classes = (IsAuthenticated,)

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
