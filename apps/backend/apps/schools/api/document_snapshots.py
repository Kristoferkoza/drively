from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..serializers.document_snapshots import DocumentHistorySerializer
from ..services.document_snapshots import build_document_history
from .memberships import get_school_student_membership


@extend_schema(responses=DocumentHistorySerializer)
class SchoolStudentDocumentHistoryView(APIView):
    """Which versions of which documents were generated for one course (DOC-04)."""

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_document_history(enrollment)
        return Response(DocumentHistorySerializer(payload).data)
