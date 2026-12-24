from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.feature_flags import MarketplaceOnlyMixin
from apps.common.query_serializers import read_query
from apps.payments.seller_accounts import submit_school_company_data

from ..selectors.managerial_finance import build_managerial_finance
from ..serializers.finances import (
    SchoolFinanceOverviewSerializer,
    SchoolFinanceSettlementDetailSerializer,
    SchoolSellerAccountSerializer,
    SchoolSellerAccountSubmissionSerializer,
)
from ..serializers.managerial_finance import ManagerialFinanceSerializer
from ..serializers.queries import FinanceListQuerySerializer
from ..services.finance_csv import build_school_finance_csv_response
from ..services.finance_reports import (
    build_school_finance_overview_payload,
    build_school_finance_settlement_payload,
    build_school_seller_account_payload,
)
from .memberships import (
    SELLER_ACCOUNT_SCOPE_REASON,
    SETTLEMENT_SCOPE_REASON,
    get_school_finance_membership,
    get_school_wide_finance_management_membership,
    get_school_wide_finance_membership,
)


@extend_schema(responses=SchoolFinanceOverviewSerializer)
class SchoolFinanceOverviewView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceOverviewSerializer(
            build_school_finance_overview_payload(
                membership, read_query(FinanceListQuerySerializer, request)
            )
        )
        return Response(serializer.data)


@extend_schema(responses={(200, "text/csv"): OpenApiTypes.STR})
class SchoolFinanceExportView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        return build_school_finance_csv_response(
            membership, read_query(FinanceListQuerySerializer, request)
        )


@extend_schema(responses=SchoolFinanceSettlementDetailSerializer)
class SchoolFinanceSettlementView(MarketplaceOnlyMixin, APIView):

    def get(self, request, school_uuid):
        membership = get_school_wide_finance_membership(
            request.user, school_uuid, SETTLEMENT_SCOPE_REASON
        )
        serializer = SchoolFinanceSettlementDetailSerializer(
            build_school_finance_settlement_payload(membership.school)
        )
        return Response(serializer.data)


@extend_schema(responses=ManagerialFinanceSerializer)
class SchoolManagerialFinanceView(APIView):
    """The managerial figures the report needs and the page did not have.

    Its own endpoint, because the overview reacts to the filter bar and these numbers do not, and one payload holding both is a confusion the metrics dictionary already records.
    """

    def get(self, request, school_uuid):
        membership = get_school_wide_finance_membership(request.user, school_uuid)
        payload = build_managerial_finance(membership.school)
        return Response(ManagerialFinanceSerializer(payload).data)


@extend_schema(responses=SchoolSellerAccountSerializer)
class SchoolSellerAccountView(MarketplaceOnlyMixin, APIView):
    """The school's billing account: what state it is in, and its company data.

    Reading takes `finances:view` and submitting `finances:manage`, both with the reach of the whole school: the account pays out for every branch at once.
    """

    def get(self, request, school_uuid):
        membership = get_school_wide_finance_membership(
            request.user, school_uuid, SELLER_ACCOUNT_SCOPE_REASON
        )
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
        membership = get_school_wide_finance_management_membership(
            request.user, school_uuid, SELLER_ACCOUNT_SCOPE_REASON
        )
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
