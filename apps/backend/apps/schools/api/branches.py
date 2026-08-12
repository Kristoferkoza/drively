"""Branch (oddział) management for the settings panel (UST-02).

The ``Branch`` model and its scope have existed since IDENT-02, but nothing let
a school see or change its own branches, the structure was set by a migration
and then frozen. These endpoints are the missing door.

Everything here is school-structure editing, so it is gated on managing school
settings, and every lookup goes through the caller's membership rather than a
uuid supplied by the client.
"""

from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import Branch, SchoolStaffMembership
from ..serializers.branches import (
    SchoolBranchSerializer,
    SchoolBranchWriteSerializer,
    SchoolMembershipBranchesWriteSerializer,
)
from ..serializers.staff.members import SchoolStaffDetailSerializer
from ..services.branches import ensure_default_branch
from .memberships import (
    get_school_settings_membership_for_branches,
    get_staff_permissions_management_membership,
)


def _branch_queryset(school):
    return Branch.objects.filter(school=school).order_by("-is_default", "name")


@extend_schema_view(
    get=extend_schema(responses=SchoolBranchSerializer(many=True)),
    post=extend_schema(
        request=SchoolBranchWriteSerializer, responses={201: SchoolBranchSerializer}
    ),
)
class SchoolBranchListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_settings_membership_for_branches(
            request.user,
            school_uuid,
            manage=False,
        )
        # The model says every school has at least one branch, but nothing in
        # the product ever enforced it: ensure_default_branch is called by
        # the seed, by migration 0062 and lazily when a resource needs a home
        # branch, so a school created after that migration has none until
        # someone adds a vehicle. Repairing it here, idempotently, means the
        # tab tells the truth instead of showing a school with no branches at
        # all - the same lazy repair resolve_membership_home_branch does.
        ensure_default_branch(membership.school)
        branches = _branch_queryset(membership.school)
        return Response(SchoolBranchSerializer(branches, many=True).data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_settings_membership_for_branches(
            request.user,
            school_uuid,
        )
        payload = SchoolBranchWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        # A new branch is never the default one: the default is the school's
        # own address and there can only ever be one (DB constraint).
        branch = Branch.objects.create(
            school=membership.school,
            is_default=False,
            **payload.validated_data,
        )
        return Response(
            SchoolBranchSerializer(branch).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema_view(
    get=extend_schema(responses=SchoolBranchSerializer),
    patch=extend_schema(request=SchoolBranchWriteSerializer, responses=SchoolBranchSerializer),
    delete=extend_schema(responses={204: None}),
)
class SchoolBranchDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, branch_uuid):
        """One branch, for the branch detail screen (AUD-03).

        The screen used to have no source but the list, which meant loading
        every branch to show one and losing the difference between "this branch
        does not exist" and "this school has no branches". Reading one branch is
        reading settings, exactly like reading the list, and the lookup goes
        through the caller's own school, so a uuid from another school is a 404
        rather than a leak.
        """
        membership = get_school_settings_membership_for_branches(
            request.user,
            school_uuid,
            manage=False,
        )
        branch = get_object_or_404(
            Branch,
            school=membership.school,
            uuid=branch_uuid,
        )
        return Response(SchoolBranchSerializer(branch).data)

    @transaction.atomic
    def patch(self, request, school_uuid, branch_uuid):
        membership = get_school_settings_membership_for_branches(
            request.user,
            school_uuid,
        )
        branch = get_object_or_404(
            Branch.objects.select_for_update(),
            school=membership.school,
            uuid=branch_uuid,
        )
        payload = SchoolBranchWriteSerializer(branch, data=request.data, partial=True)
        payload.is_valid(raise_exception=True)
        payload.save()

        return Response(SchoolBranchSerializer(branch).data)

    @transaction.atomic
    def delete(self, request, school_uuid, branch_uuid):
        """Deactivate a branch. Never a hard delete.

        Lessons, vehicles and enrolments point at branches with ``PROTECT``, so
        a real delete would either fail or take history with it. The default
        branch cannot be deactivated at all: it is the one every school is
        guaranteed to have, and the fallback that resource creation assigns to.
        """
        membership = get_school_settings_membership_for_branches(
            request.user,
            school_uuid,
        )
        branch = get_object_or_404(
            Branch.objects.select_for_update(),
            school=membership.school,
            uuid=branch_uuid,
        )

        if branch.is_default:
            raise ValidationError(
                "Nie można wyłączyć oddziału głównego: to jedyny oddział, "
                "który szkoła ma zawsze.",
            )

        branch.is_active = False
        branch.save(update_fields=["is_active", "updated_at"])
        return Response(SchoolBranchSerializer(branch).data)


@extend_schema(
    request=SchoolMembershipBranchesWriteSerializer, responses=SchoolStaffDetailSerializer
)
class SchoolStaffBranchesView(APIView):
    """Which branches one membership reaches (UST-02).

    Narrowing someone's branch scope is narrowing their access, so this shares
    the gate with the permission editor rather than with reading settings.
    """

    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(
            request.user,
            school_uuid,
        )
        payload = SchoolMembershipBranchesWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        target = get_object_or_404(
            SchoolStaffMembership.objects.select_for_update(),
            school=membership.school,
            user__uuid=staff_uuid,
        )

        # Widening your own branch scope is a self-granted access increase, so it
        # shares the self-edit guard with the permission editor (staff.py): the
        # capability lets you scope colleagues, never yourself.
        if target.pk == membership.pk:
            raise PermissionDenied("Nie możesz zmienić własnego zakresu oddziałów.")

        all_branches = payload.validated_data["allBranches"]
        target.all_branches = all_branches
        target.save(update_fields=["all_branches", "updated_at"])

        if all_branches:
            # The marker wins, so a stale assignment list is cleared rather
            # than left to reappear if the marker is ever flipped back.
            target.branches.clear()
        else:
            branches = Branch.objects.filter(
                school=membership.school,
                uuid__in=payload.validated_data["branchUuids"],
            )
            # Assigning across schools is impossible by construction: the
            # queryset is filtered by the caller's own school first.
            target.branches.set(branches)

        return Response(
            {
                "allBranches": target.all_branches,
                "branchUuids": [
                    str(uuid) for uuid in target.branches.values_list("uuid", flat=True)
                ],
            },
        )
