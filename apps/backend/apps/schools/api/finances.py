from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.seller_accounts import submit_school_company_data

from ..selectors.managerial_finance import build_managerial_finance
from ..serializers.finances import (
    SchoolFinanceOverviewSerializer,
    SchoolFinanceSettlementDetailSerializer,
    SchoolSellerAccountSerializer,
    SchoolSellerAccountSubmissionSerializer,
)
from ..serializers.managerial_finance import ManagerialFinanceSerializer
from ..services.payments import (
    build_school_finance_csv_response,
    build_school_finance_overview_payload,
    build_school_finance_settlement_payload,
    build_school_seller_account_payload,
)
from .memberships import (
    get_school_finance_management_membership,
    get_school_finance_membership,
)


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


@extend_schema(responses=SchoolSellerAccountSerializer)
class SchoolSellerAccountView(APIView):
    """The school's billing account: what state it is in, and its company data.

    Reading takes `finances:view`, submitting takes `finances:manage`, the same
    split the rest of finances uses. Both resolve the school through the
    membership helper, so the identifier in the URL only ever reaches a school
    the caller belongs to.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        return Response(
            SchoolSellerAccountSerializer(
                build_school_seller_account_payload(membership.school)
            ).data
        )

    @extend_schema(
        request=SchoolSellerAccountSubmissionSerializer,
        responses=SchoolSellerAccountSerializer,
    )
    def put(self, request, school_uuid):
        membership = get_school_finance_management_membership(request.user, school_uuid)
        serializer = SchoolSellerAccountSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        submit_school_company_data(
            school=membership.school,
            tax_id=serializer.validated_data["taxId"],
            registry_id=serializer.validated_data["registryId"],
            bank_account=serializer.validated_data["bankAccount"],
        )

        return Response(
            SchoolSellerAccountSerializer(
                build_school_seller_account_payload(membership.school)
            ).data
        )
