from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..serializers.authority_report import (
    AuthorityCompletedParticipantsReportSerializer,
    AuthorityInternalExamReportSerializer,
    AuthorityParticipantsReportSerializer,
)
from ..services.authority_report import (
    build_completed_participants_report,
    build_internal_exam_report,
    build_participants_report,
)
from .memberships import get_school_student_membership


class SchoolAuthorityParticipantsReportView(APIView):
    """Art. 27 ust. 1 pkt 1 report: participants and the first class (L26-LEX-04)."""

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_participants_report(membership)
        return Response(AuthorityParticipantsReportSerializer(payload).data)


class SchoolAuthorityInternalExamReportView(APIView):
    """Art. 27 ust. 1 pkt 3 report: upcoming internal exams (L26-LEX-04)."""

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_internal_exam_report(membership)
        return Response(AuthorityInternalExamReportSerializer(payload).data)


class SchoolAuthorityCompletedParticipantsReportView(APIView):
    """Art. 27 ust. 1 pkt 4 report: participants of courses that ended (L26-LEX-04)."""

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_completed_participants_report(membership)
        return Response(AuthorityCompletedParticipantsReportSerializer(payload).data)
