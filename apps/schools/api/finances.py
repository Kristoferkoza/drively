from ._shared import (
    APIView,
    IsAuthenticated,
    Response,
    SchoolFinanceOverviewSerializer,
    build_school_finance_csv_response,
    build_school_finance_overview_payload,
    get_school_finance_membership,
)


class SchoolFinanceOverviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceOverviewSerializer(
            build_school_finance_overview_payload(membership.school, request)
        )
        return Response(serializer.data)


class SchoolFinanceExportView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        return build_school_finance_csv_response(membership.school, request)
