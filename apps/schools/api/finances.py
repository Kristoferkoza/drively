from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.payments.services import PaymentCheckoutError

from ..serializers.finances import (
    SchoolFinanceOverviewSerializer,
    SchoolFinancePayoutRequestResponseSerializer,
    SchoolFinancePayoutRequestSerializer,
    SchoolFinanceSettlementDetailSerializer,
)
from ..services.payments import (
    build_school_finance_csv_response,
    build_school_finance_overview_payload,
    build_school_finance_settlement_payload,
    request_school_finance_payout,
)
from .memberships import get_school_finance_membership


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


class SchoolFinanceSettlementView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceSettlementDetailSerializer(
            build_school_finance_settlement_payload(membership.school)
        )
        return Response(serializer.data)


class SchoolFinancePayoutRequestView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinancePayoutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            payload = request_school_finance_payout(
                membership.school,
                notes=serializer.validated_data.get("notes", ""),
            )
        except PaymentCheckoutError as exc:
            return Response(
                {"detail": str(exc), "code": "payout-not-available"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        response_serializer = SchoolFinancePayoutRequestResponseSerializer(payload)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
