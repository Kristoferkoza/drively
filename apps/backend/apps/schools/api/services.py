from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolService
from ..serializers.services import (
    SchoolServiceManagementSerializer,
    SchoolServiceWriteSerializer,
)
from .memberships import get_school_pricing_management_membership, get_school_pricing_membership


@extend_schema_view(
    get=extend_schema(responses=SchoolServiceManagementSerializer(many=True)),
    post=extend_schema(
        request=SchoolServiceWriteSerializer, responses={201: SchoolServiceManagementSerializer}
    ),
)
class SchoolServiceListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self, school):
        return (
            SchoolService.objects.filter(school=school)
            .prefetch_related("categories")
            .order_by("sort_order", "name")
        )

    def get(self, request, school_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        serializer = SchoolServiceManagementSerializer(
            self.get_queryset(membership.school),
            many=True,
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        serializer = SchoolServiceWriteSerializer(
            data=request.data,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        service = serializer.save()
        response_serializer = SchoolServiceManagementSerializer(
            self.get_queryset(membership.school).get(pk=service.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    get=extend_schema(responses=SchoolServiceManagementSerializer),
    patch=extend_schema(
        request=SchoolServiceWriteSerializer, responses=SchoolServiceManagementSerializer
    ),
    delete=extend_schema(responses={204: None}),
)
class SchoolServiceDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, school, service_uuid):
        return get_object_or_404(
            SchoolService.objects.filter(school=school).prefetch_related("categories"),
            uuid=service_uuid,
        )

    def get(self, request, school_uuid, service_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        service = self.get_object(membership.school, service_uuid)
        return Response(SchoolServiceManagementSerializer(service).data)

    @transaction.atomic
    def patch(self, request, school_uuid, service_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        service = self.get_object(membership.school, service_uuid)
        serializer = SchoolServiceWriteSerializer(
            service,
            data=request.data,
            partial=True,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        service = serializer.save()
        response_serializer = SchoolServiceManagementSerializer(
            self.get_object(membership.school, service.uuid)
        )
        return Response(response_serializer.data)

    @transaction.atomic
    def delete(self, request, school_uuid, service_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        service = get_object_or_404(
            SchoolService.objects.select_for_update().filter(school=membership.school),
            uuid=service_uuid,
        )
        service.is_active = False
        service.save(update_fields=("is_active", "updated_at"))
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=None, responses=SchoolServiceManagementSerializer)
class SchoolServiceDeactivateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, service_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        service = get_object_or_404(
            SchoolService.objects.select_for_update().filter(school=membership.school),
            uuid=service_uuid,
        )
        service.is_active = False
        service.save(update_fields=("is_active", "updated_at"))
        response_serializer = SchoolServiceManagementSerializer(
            SchoolService.objects.prefetch_related("categories").get(pk=service.pk)
        )
        return Response(response_serializer.data)
