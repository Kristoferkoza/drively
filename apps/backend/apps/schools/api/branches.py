"""Branch (oddział) management for the settings panel.

School-structure editing, so it is gated on managing school settings and every lookup goes through the caller's membership rather than a uuid supplied by the client.
"""

from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.branches import get_school_branches, lock_school_branch
from ..serializers.branches import (
    SchoolBranchSerializer,
    SchoolBranchWriteSerializer,
)
from ..services.branches import create_school_branch, ensure_default_branch
from .memberships import (
    get_school_branch_management_membership,
    get_school_branch_membership,
)


def _branch_queryset(school):
    return get_school_branches(school)


def _reread(membership, branch):
    # A written row carries no staff count; the response reads it the way the list does.
    return get_school_branches(membership.school).get(pk=branch.pk)


@extend_schema_view(
    get=extend_schema(responses=SchoolBranchSerializer(many=True)),
    post=extend_schema(
        request=SchoolBranchWriteSerializer, responses={201: SchoolBranchSerializer}
    ),
)
class SchoolBranchListCreateView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_branch_membership(request.user, school_uuid)
        # Nothing enforces the model's "every school has a branch" until a
        # resource needs a home branch, so the tab repairs it idempotently the
        # same way resolve_membership_home_branch does.
        ensure_default_branch(membership.school)
        branches = _branch_queryset(membership.school)
        return Response(SchoolBranchSerializer(branches, many=True).data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_branch_management_membership(request.user, school_uuid)
        payload = SchoolBranchWriteSerializer(
            data=request.data, context={"school": membership.school}
        )
        payload.is_valid(raise_exception=True)

        branch = create_school_branch(membership.school, payload.validated_data)
        return Response(
            SchoolBranchSerializer(_reread(membership, branch)).data,
            status=status.HTTP_201_CREATED,
        )


@extend_schema_view(
    get=extend_schema(responses=SchoolBranchSerializer),
    patch=extend_schema(request=SchoolBranchWriteSerializer, responses=SchoolBranchSerializer),
    delete=extend_schema(responses={204: None}),
)
class SchoolBranchDetailView(APIView):

    def get(self, request, school_uuid, branch_uuid):
        """One branch, for the branch detail screen.

        The lookup goes through the caller's own school, so a uuid from another one is a 404 rather than a leak.
        """
        membership = get_school_branch_membership(request.user, school_uuid)
        branch = get_object_or_404(
            get_school_branches(membership.school),
            uuid=branch_uuid,
        )
        return Response(SchoolBranchSerializer(branch).data)

    @transaction.atomic
    def patch(self, request, school_uuid, branch_uuid):
        membership = get_school_branch_management_membership(request.user, school_uuid)
        branch = get_object_or_404(
            lock_school_branch(),
            school=membership.school,
            uuid=branch_uuid,
        )
        payload = SchoolBranchWriteSerializer(
            branch, data=request.data, partial=True, context={"school": membership.school}
        )
        payload.is_valid(raise_exception=True)
        payload.save()

        return Response(SchoolBranchSerializer(_reread(membership, branch)).data)

    @transaction.atomic
    def delete(self, request, school_uuid, branch_uuid):
        """Deactivate a branch. Never a hard delete.

        Lessons, vehicles and enrolments point at a branch with ``PROTECT``, and the default one cannot be deactivated because resource creation falls back to it.
        """
        membership = get_school_branch_management_membership(request.user, school_uuid)
        branch = get_object_or_404(
            lock_school_branch(),
            school=membership.school,
            uuid=branch_uuid,
        )

        if branch.is_default:
            raise ValidationError(
                "Nie można wyłączyć oddziału głównego: to jedyny oddział, "
                "który szkoła ma zawsze.",
                code="main_branch_cannot_close",
            )

        branch.is_active = False
        branch.save(update_fields=["is_active", "updated_at"])
        return Response(SchoolBranchSerializer(_reread(membership, branch)).data)
