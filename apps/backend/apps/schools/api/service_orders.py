from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..selectors.service_orders import (
    awaiting_fulfillment_q,
    filter_service_orders,
    get_user_driving_hour_balances,
    get_user_service_order_details,
    get_user_service_orders,
    order_school_service_orders,
)
from ..serializers.queries import ServiceOrderListQuerySerializer
from ..serializers.service_orders import (
    DrivingHourBalanceSerializer,
    MySchoolServiceOrderListResponseSerializer,
    MySchoolServiceOrderSerializer,
    SchoolServiceOrderFulfillmentUpdateSerializer,
    SchoolServiceOrderManagementSerializer,
)
from ..services.service_orders import get_school_service_orders
from .memberships import (
    get_school_finance_management_membership,
    get_school_finance_membership,
)


@extend_schema(responses=DrivingHourBalanceSerializer(many=True))
class MyDrivingHourBalanceListView(APIView):

    def get_queryset(self):
        return get_user_driving_hour_balances(self.request.user)

    def get(self, request):
        serializer = DrivingHourBalanceSerializer(self.get_queryset(), many=True)
        return Response(serializer.data)


@extend_schema_view(
    get=extend_schema(
        operation_id="v1_schools_my_service_orders_list",
        responses=MySchoolServiceOrderListResponseSerializer,
    )
)
class MySchoolServiceOrderListView(APIView):

    def get_queryset(self):
        self.query = read_query(ServiceOrderListQuerySerializer, self.request)
        return filter_service_orders(
            get_user_service_orders(self.request.user),
            self.query,
            ("school__name", "service__name", "source_label"),
        )

    def get(self, request):
        queryset = self.get_queryset()
        total_count = queryset.count()
        offset, limit = self.query["offset"], self.query["limit"]
        serializer = MySchoolServiceOrderSerializer(
            queryset[offset : offset + limit],
            many=True,
        )
        return Response(
            {
                "orders": serializer.data,
                "ordersTotalCount": total_count,
            }
        )


@extend_schema(responses=MySchoolServiceOrderSerializer)
class MySchoolServiceOrderDetailView(APIView):

    def get_queryset(self):
        return get_user_service_order_details(self.request.user)

    def get(self, request, order_uuid):
        order = get_object_or_404(self.get_queryset(), uuid=order_uuid)
        return Response(MySchoolServiceOrderSerializer(order).data)


@extend_schema(responses=SchoolServiceOrderManagementSerializer(many=True))
class SchoolServiceOrderListView(APIView):

    def get_queryset(self, membership):
        self.query = read_query(ServiceOrderListQuerySerializer, self.request)
        queryset = order_school_service_orders(
            get_school_service_orders(membership).select_related(
                "user", "school", "service", "driving_hour_balance"
            ),
            self.query.get("sortBy"),
        )
        return filter_service_orders(
            queryset,
            self.query,
            (
                "user__email",
                "user__first_name",
                "user__last_name",
                "service__name",
                "source_label",
            ),
        )

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        queryset = self.get_queryset(membership)
        total_count = queryset.count()
        # The orders tab's count: the inbox item's rule over what this reader sees.
        awaiting_count = (
            get_school_service_orders(membership).filter(awaiting_fulfillment_q()).count()
        )
        offset, limit = self.query["offset"], self.query["limit"]
        serializer = SchoolServiceOrderManagementSerializer(
            queryset[offset : offset + limit],
            many=True,
        )
        return Response(
            {
                "orders": serializer.data,
                "ordersTotalCount": total_count,
                "awaitingFulfillmentCount": awaiting_count,
            }
        )


@extend_schema_view(
    get=extend_schema(responses=SchoolServiceOrderManagementSerializer),
    patch=extend_schema(
        request=SchoolServiceOrderFulfillmentUpdateSerializer,
        responses=SchoolServiceOrderManagementSerializer,
    ),
)
class SchoolServiceOrderDetailView(APIView):

    def get_object(self, membership, order_uuid, *, lock=False):
        queryset = get_school_service_orders(membership).select_related(
            "user",
            "school",
            "service",
            "driving_hour_balance",
        )
        if lock:
            queryset = queryset.select_for_update(of=("self",))
        return get_object_or_404(queryset, uuid=order_uuid)

    def get(self, request, school_uuid, order_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        order = self.get_object(membership, order_uuid)
        return Response(SchoolServiceOrderManagementSerializer(order).data)

    @transaction.atomic
    def patch(self, request, school_uuid, order_uuid):
        membership = get_school_finance_management_membership(request.user, school_uuid)
        order = self.get_object(membership, order_uuid, lock=True)
        serializer = SchoolServiceOrderFulfillmentUpdateSerializer(
            order,
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        # The update only touches fields on the locked instance, so it already
        # carries the new state and its related rows; no second read.
        return Response(
            SchoolServiceOrderManagementSerializer(order).data, status=status.HTTP_200_OK
        )
