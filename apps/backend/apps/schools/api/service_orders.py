from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DrivingHourBalance, SchoolServiceOrder
from ..serializers.service_orders import (
    DrivingHourBalanceSerializer,
    MySchoolServiceOrderListResponseSerializer,
    MySchoolServiceOrderSerializer,
    SchoolServiceOrderFulfillmentUpdateSerializer,
    SchoolServiceOrderManagementSerializer,
)
from .memberships import (
    get_school_finance_management_membership,
    get_school_finance_membership,
)


@extend_schema(responses=DrivingHourBalanceSerializer(many=True))
class MyDrivingHourBalanceListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return (
            DrivingHourBalance.objects.filter(user=self.request.user)
            .select_related("school", "service", "service_order", "category")
            .prefetch_related("service__categories")
            .order_by("school__name", "service__name", "-created_at")
        )

    def get(self, request):
        serializer = DrivingHourBalanceSerializer(self.get_queryset(), many=True)
        return Response(serializer.data)


@extend_schema(responses=MySchoolServiceOrderListResponseSerializer)
class MySchoolServiceOrderListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        queryset = (
            SchoolServiceOrder.objects.filter(user=self.request.user)
            .select_related("school", "service", "driving_hour_balance")
            .order_by("-paid_at", "-created_at")
        )
        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter.upper())

        fulfillment_status = self.request.query_params.get("fulfillmentStatus")
        if fulfillment_status:
            queryset = queryset.filter(fulfillment_status=fulfillment_status.upper())

        service_type = self.request.query_params.get("serviceType")
        if service_type:
            queryset = queryset.filter(service_type=service_type.upper())

        fulfillment_type = self.request.query_params.get("fulfillmentType")
        if fulfillment_type:
            queryset = queryset.filter(fulfillment_type=fulfillment_type.upper())

        search_query = (self.request.query_params.get("q") or "").strip()
        if search_query:
            queryset = queryset.filter(
                Q(school__name__icontains=search_query)
                | Q(service__name__icontains=search_query)
                | Q(source_label__icontains=search_query)
            )
        return queryset

    def get(self, request):
        queryset = self.get_queryset()
        total_count = queryset.count()
        limit = max(min(int(request.query_params.get("limit", 50)), 100), 1)
        offset = max(int(request.query_params.get("offset", 0)), 0)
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
    permission_classes = (IsAuthenticated,)

    def get_queryset(self):
        return SchoolServiceOrder.objects.filter(user=self.request.user).select_related(
            "school",
            "service",
            "driving_hour_balance",
        )

    def get(self, request, order_uuid):
        order = get_object_or_404(self.get_queryset(), uuid=order_uuid)
        return Response(MySchoolServiceOrderSerializer(order).data)


@extend_schema(responses=SchoolServiceOrderManagementSerializer(many=True))
class SchoolServiceOrderListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self, school):
        queryset = (
            SchoolServiceOrder.objects.filter(school=school)
            .select_related("user", "school", "service", "driving_hour_balance")
            .order_by("-paid_at", "-created_at")
        )
        status_filter = self.request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter.upper())

        fulfillment_status = self.request.query_params.get("fulfillmentStatus")
        if fulfillment_status:
            queryset = queryset.filter(fulfillment_status=fulfillment_status.upper())

        service_type = self.request.query_params.get("serviceType")
        if service_type:
            queryset = queryset.filter(service_type=service_type.upper())

        fulfillment_type = self.request.query_params.get("fulfillmentType")
        if fulfillment_type:
            queryset = queryset.filter(fulfillment_type=fulfillment_type.upper())

        search_query = (self.request.query_params.get("q") or "").strip()
        if search_query:
            queryset = queryset.filter(
                Q(user__email__icontains=search_query)
                | Q(user__first_name__icontains=search_query)
                | Q(user__last_name__icontains=search_query)
                | Q(service__name__icontains=search_query)
                | Q(source_label__icontains=search_query)
            )
        return queryset

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        queryset = self.get_queryset(membership.school)
        total_count = queryset.count()
        limit = max(min(int(request.query_params.get("limit", 50)), 100), 1)
        offset = max(int(request.query_params.get("offset", 0)), 0)
        serializer = SchoolServiceOrderManagementSerializer(
            queryset[offset : offset + limit],
            many=True,
        )
        return Response(
            {
                "orders": serializer.data,
                "ordersTotalCount": total_count,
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
    permission_classes = (IsAuthenticated,)

    def get_object(self, school, order_uuid, *, lock=False):
        queryset = SchoolServiceOrder.objects.filter(school=school).select_related(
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
        order = self.get_object(membership.school, order_uuid)
        return Response(SchoolServiceOrderManagementSerializer(order).data)

    @transaction.atomic
    def patch(self, request, school_uuid, order_uuid):
        membership = get_school_finance_management_membership(request.user, school_uuid)
        order = self.get_object(membership.school, order_uuid, lock=True)
        serializer = SchoolServiceOrderFulfillmentUpdateSerializer(
            order,
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        response_serializer = SchoolServiceOrderManagementSerializer(
            self.get_object(membership.school, order.uuid),
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)
