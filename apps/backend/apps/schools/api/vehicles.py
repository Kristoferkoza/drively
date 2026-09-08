from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolVehicle
from ..selectors.branch_scope import apply_branch_scope
from ..selectors.vehicles import apply_school_vehicle_filters, get_school_vehicle_queryset
from ..serializers.vehicles import SchoolVehicleSerializer, SchoolVehicleWriteSerializer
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
        vehicle = serializer.save(
            school=membership.school,
            # QA-46: filed where the creator says, not where they nominally
            # sit. `resolve_membership_home_branch` answers the school default
            # once a member has more than one branch, and for a branch-scoped
            # office that is a branch outside their own reach: the vehicle they
            # had just added was missing from their own list. Same resolver as
            # the learner enrolment, the theory class and the office task
            # (QA-30, QA-44).
            branch=resolve_creation_branch(membership, serializer.validated_data.get("branchUuid")),
        )
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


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
            apply_branch_scope(
                SchoolVehicle.objects.select_for_update()
                .select_related("license_category")
                .filter(school=membership.school),
                membership,
            ),
            uuid=vehicle_uuid,
        )
        # QA-46 review: the write serializer is shared with the create, so it
        # accepts `branchUuid`. Moving a vehicle between branches is a separate
        # decision and this endpoint does not make it, so the key is refused
        # rather than accepted and dropped: a 200 that silently ignores a field
        # the schema advertises is the worse answer.
        if "branchUuid" in request.data:
            raise ValidationError(
                {
                    "branchUuid": (
                        "Edycja pojazdu nie przenosi go między oddziałami. "
                        "Oddział wybiera się przy dodawaniu pojazdu."
                    )
                }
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


@extend_schema(request=None, responses=SchoolVehicleSerializer)
class SchoolVehicleDeactivateView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            apply_branch_scope(
                SchoolVehicle.objects.select_for_update().filter(school=membership.school),
                membership,
            ),
            uuid=vehicle_uuid,
        )
        deactivate_school_vehicle(vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)
