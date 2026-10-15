from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..serializers.authority_report import (
    AuthorityAnnualReportSerializer,
    AuthorityParticipantsReportSerializer,
)
from ..serializers.queries import AuthorityParticipantsQuerySerializer, YearQuerySerializer
from ..services.authority_report import (
    build_annual_report,
    build_participants_report,
)
from .memberships import get_school_wide_student_management_membership

# Every report here lists the whole school and art. 27 obliges the manager, so
# they gate at `students:manage` like the training register: `students:view`
# would hand an instructor preset the full roster with names and dates.


@extend_schema(responses=AuthorityParticipantsReportSerializer)
class SchoolAuthorityParticipantsReportView(APIView):
    """Art. 27 ust. 1 pkt 1 report: participants and the first class."""

    def get(self, request, school_uuid):
        membership = get_school_wide_student_management_membership(request.user, school_uuid)
        query = read_query(AuthorityParticipantsQuerySerializer, request)
        payload = build_participants_report(
            membership, intake_from=query.get("intakeFrom"), intake_to=query.get("intakeTo")
        )
        return Response(AuthorityParticipantsReportSerializer(payload).data)


@extend_schema(responses=AuthorityAnnualReportSerializer)
class SchoolAuthorityAnnualReportView(APIView):
    """Art. 27 ust. 1 pkt 6 report: the courses run in one year."""

    def get(self, request, school_uuid):
        membership = get_school_wide_student_management_membership(request.user, school_uuid)
        year = read_query(YearQuerySerializer, request)["year"] or timezone.localdate().year - 1
        payload = build_annual_report(membership, year=year)
        return Response(AuthorityAnnualReportSerializer(payload).data)
