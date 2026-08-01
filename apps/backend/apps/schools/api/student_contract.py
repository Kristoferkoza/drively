from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..serializers.student_contract import StudentContractSerializer
from ..services.document_snapshots import record_document_snapshot
from ..services.student_contract import build_student_contract
from .memberships import get_school_student_management_membership


@extend_schema(responses=StudentContractSerializer)
class SchoolStudentContractView(APIView):
    """The training contract for one course (L26-LEX-02).

    Managing students rather than merely viewing them: the contract carries the
    price and the payment terms, which is not part of an instructor's job.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_student_contract(enrollment)
        record_document_snapshot(
            enrollment,
            kind="contract",
            payload=payload,
            template_version=payload.get("templateVersion", ""),
            user=request.user,
        )
        return Response(StudentContractSerializer(payload).data)
