from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolVehicle
from ..selectors.vehicles import apply_school_vehicle_filters, get_school_vehicle_queryset
from ..serializers.vehicles import SchoolVehicleSerializer, SchoolVehicleWriteSerializer
from ..services.vehicles import deactivate_school_vehicle
from .memberships import get_school_vehicle_management_membership, get_school_vehicle_membership


class SchoolVehicleListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        queryset = apply_school_vehicle_filters(
            get_school_vehicle_queryset(membership.school),
            request,
        )
        serializer = SchoolVehicleSerializer(queryset, many=True)
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        serializer = SchoolVehicleWriteSerializer(
            data=request.data,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        vehicle = serializer.save(school=membership.school)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolVehicleDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        vehicle = get_object_or_404(
            get_school_vehicle_queryset(membership.school),
            uuid=vehicle_uuid,
        )
        return Response(SchoolVehicleSerializer(vehicle).data)

    @transaction.atomic
    def patch(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            SchoolVehicle.objects.select_for_update().select_related(
                "license_category"
            ),
            school=membership.school,
            uuid=vehicle_uuid,
        )
        serializer = SchoolVehicleWriteSerializer(
            data=request.data,
            context={"school": membership.school, "instance": vehicle},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(school=membership.school, instance=vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)


class SchoolVehicleDeactivateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            SchoolVehicle.objects.select_for_update(),
            school=membership.school,
            uuid=vehicle_uuid,
        )
        deactivate_school_vehicle(vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)
