from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.managerial_finance import build_managerial_finance
from ..serializers.finances import (
    SchoolFinanceOverviewSerializer,
    SchoolFinanceSettlementDetailSerializer,
)
from ..serializers.managerial_finance import ManagerialFinanceSerializer
from ..services.payments import (
    build_school_finance_csv_response,
    build_school_finance_overview_payload,
    build_school_finance_settlement_payload,
)
from .memberships import get_school_finance_membership


@extend_schema(responses=SchoolFinanceOverviewSerializer)
class SchoolFinanceOverviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceOverviewSerializer(
            build_school_finance_overview_payload(membership.school, request)
        )
        return Response(serializer.data)


@extend_schema(responses={(200, "text/csv"): OpenApiTypes.STR})
class SchoolFinanceExportView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        return build_school_finance_csv_response(membership.school, request, membership=membership)


@extend_schema(responses=SchoolFinanceSettlementDetailSerializer)
class SchoolFinanceSettlementView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceSettlementDetailSerializer(
            build_school_finance_settlement_payload(membership.school)
        )
        return Response(serializer.data)


@extend_schema(responses=ManagerialFinanceSerializer)
class SchoolManagerialFinanceView(APIView):
    """The managerial figures AN-010 asked for that the page did not have.

    L26-AN-10 slice 4/8. Deliberately a separate endpoint rather than more
    fields on the overview: the overview reacts to the finance filter bar and
    these numbers do not. Mixing filtered and unfiltered figures in one payload
    is exactly the confusion the metrics dictionary already records between the
    dashboard revenue widget and the finances one.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        payload = build_managerial_finance(membership.school)
        return Response(ManagerialFinanceSerializer(payload).data)
