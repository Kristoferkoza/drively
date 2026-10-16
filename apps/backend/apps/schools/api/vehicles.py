from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import StaleWrite, is_stale_write
from apps.common.query_serializers import read_query

from ..selectors.branch_scope import apply_branch_scope
from ..selectors.vehicles import (
    apply_school_vehicle_filters,
    count_scoped_fleet,
    get_school_vehicle_queryset,
    lock_scoped_school_vehicle,
)
from ..serializers.queries import VehicleListQuerySerializer
from ..serializers.vehicles import (
    SchoolVehicleSerializer,
    SchoolVehicleSummarySerializer,
    SchoolVehicleWriteSerializer,
)
from ..services.branches import resolve_creation_branch
from ..services.vehicles import deactivate_school_vehicle
from .memberships import get_school_vehicle_management_membership, get_school_vehicle_membership


@extend_schema_view(
    get=extend_schema(responses=SchoolVehicleSerializer(many=True)),
    post=extend_schema(
        request=SchoolVehicleWriteSerializer, responses={201: SchoolVehicleSerializer}
    ),
)
class SchoolVehicleListCreateView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        queryset = apply_school_vehicle_filters(
            apply_branch_scope(
                get_school_vehicle_queryset(membership.school),
                membership,
            ),
            read_query(VehicleListQuerySerializer, request),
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
        vehicle = serializer.save(
            school=membership.school,
            # Filed where the creator says rather than where they nominally
            # sit, through the resolver the enrolment and the office task use:
            # the school default can be a branch outside their own reach.
            branch=resolve_creation_branch(membership, serializer.validated_data.get("branchUuid")),
        )
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(responses=SchoolVehicleSummarySerializer)
class SchoolVehicleSummaryView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        # The same count as the hub tile and the fleet report, never a count of the list.
        counts = count_scoped_fleet(membership)
        serializer = SchoolVehicleSummarySerializer(
            {
                "totalCount": counts["total"],
                "activeCount": counts["active"],
                "inServiceCount": counts["in_service"],
                "retiredCount": counts["retired"],
            }
        )
        return Response(serializer.data)


@extend_schema_view(
    get=extend_schema(responses=SchoolVehicleSerializer),
    patch=extend_schema(request=SchoolVehicleWriteSerializer, responses=SchoolVehicleSerializer),
)
class SchoolVehicleDetailView(APIView):

    def get(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        vehicle = get_object_or_404(
            apply_branch_scope(
                get_school_vehicle_queryset(membership.school),
                membership,
            ),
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
            lock_scoped_school_vehicle(membership),
            uuid=vehicle_uuid,
        )
        # The create serializer is shared, so `branchUuid` is refused rather
        # than accepted and dropped: moving a vehicle is a separate decision and
        # a 200 ignoring an advertised field is the worse answer.
        if "branchUuid" in request.data:
            raise ValidationError(
                {
                    "branchUuid": (
                        "Edycja pojazdu nie przenosi go między oddziałami. "
                        "Oddział wybiera się przy dodawaniu pojazdu."
                    )
                },
                code="branch_change_forbidden",
            )
        serializer = SchoolVehicleWriteSerializer(
            data=request.data,
            context={"school": membership.school, "instance": vehicle},
        )
        serializer.is_valid(raise_exception=True)
        if is_stale_write(serializer.validated_data.get("expectedUpdatedAt"), vehicle.updated_at):
            raise StaleWrite
        serializer.save(school=membership.school, instance=vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)


@extend_schema(request=None, responses=SchoolVehicleSerializer)
class SchoolVehicleDeactivateView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            lock_scoped_school_vehicle(membership),
            uuid=vehicle_uuid,
        )
        deactivate_school_vehicle(vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)
