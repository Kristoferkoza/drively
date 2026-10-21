from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    SchoolStaffMembershipStatus,
)
from ..permissions import (
    WORK_PERMISSION_PRESET_LABELS,
    WORK_PERMISSION_PRESETS,
)
from ..selectors.common import get_pending_join_requests
from ..selectors.staff import get_pending_school_join_requests, lock_pending_join_request
from ..serializers.staff.join_requests import (
    MySchoolStaffJoinRequestSerializer,
    SchoolStaffJoinRequestApproveSerializer,
    SchoolStaffJoinRequestCreateSerializer,
    SchoolStaffJoinRequestSerializer,
)
from ..services.join_request_notifications import (
    notify_school_about_join_request,
    notify_user_about_join_request_decision,
)
from ..services.membership import (
    get_or_create_pending_membership,
    reject_permission_escalation,
    resolve_approval_reach,
    set_membership_permissions,
    transition_membership_status,
)
from .memberships import get_staff_join_request_management_membership


@extend_schema_view(
    get=extend_schema(responses=MySchoolStaffJoinRequestSerializer(many=True)),
    post=extend_schema(
        request=SchoolStaffJoinRequestCreateSerializer,
        responses={201: SchoolStaffJoinRequestSerializer},
    ),
)
class SchoolStaffJoinRequestListCreateView(APIView):
    """The requester's own view of the join code they submitted.

    Scoped by ``user`` alone, ``SchoolStaffJoinRequest`` carrying no row level policy, so no scope bootstrap is needed.
    """

    def get(self, request):
        join_requests = get_pending_join_requests(request.user)
        serializer = MySchoolStaffJoinRequestSerializer(join_requests, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = SchoolStaffJoinRequestCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        request_created = serializer.validated_data["existingRequest"] is None
        # One transaction: a request whose deciders were never told would stay
        # silent, since a retry finds it waiting and tells nobody twice.
        with transaction.atomic():
            join_request = serializer.save()
            if request_created:
                notify_school_about_join_request(join_request)
        response_status = status.HTTP_201_CREATED if request_created else status.HTTP_200_OK
        return Response(
            serializer.to_representation(join_request),
            status=response_status,
        )


@extend_schema(responses=SchoolStaffJoinRequestSerializer(many=True))
class SchoolStaffJoinRequestListView(APIView):

    def get(self, request, school_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_requests = get_pending_school_join_requests(membership.school)
        serializer = SchoolStaffJoinRequestSerializer(join_requests, many=True)
        return Response(serializer.data)


@extend_schema(
    request=SchoolStaffJoinRequestApproveSerializer, responses=SchoolStaffJoinRequestSerializer
)
class SchoolStaffJoinRequestApproveView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        payload = SchoolStaffJoinRequestApproveSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        preset = payload.validated_data["preset"]
        granted = WORK_PERMISSION_PRESETS[preset]
        reject_permission_escalation(membership, granted)
        scope, branch_ids = resolve_approval_reach(membership, granted)

        join_request = get_object_or_404(
            lock_pending_join_request(membership.school),
            uuid=request_uuid,
        )

        staff_membership = get_or_create_pending_membership(
            user=join_request.user,
            school=join_request.school,
        )
        # The reach follows the preset rather than a default: an instructor
        # lands on their own rows, an office preset on the approver's reach,
        # and changing it later stays a deliberate edit on the access card.
        if staff_membership.data_scope != scope:
            staff_membership.data_scope = scope
            staff_membership.save(update_fields=["data_scope", "updated_at"])
        staff_membership.branches.set(branch_ids)
        set_membership_permissions(
            staff_membership,
            granted,
            actor=request.user,
            reason=(
                "Nadano uprawnienia z presetu "
                f"„{WORK_PERMISSION_PRESET_LABELS[preset]}” przy akceptacji prośby."
            ),
        )

        # Raises ValidationError (400) instead of silently reactivating a
        # revoked membership; a same-state active membership is a no-op.
        transition_membership_status(
            staff_membership,
            SchoolStaffMembershipStatus.ACTIVE,
            actor=request.user,
            reason="Zaakceptowano prośbę o dołączenie do szkoły.",
        )

        join_request.approve(request.user)
        notify_user_about_join_request_decision(
            join_request,
            school=membership.school,
            approved=True,
        )
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


@extend_schema(request=None, responses=SchoolStaffJoinRequestSerializer)
class SchoolStaffJoinRequestRejectView(APIView):

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            lock_pending_join_request(membership.school),
            uuid=request_uuid,
        )

        join_request.reject(request.user)
        notify_user_about_join_request_decision(
            join_request,
            school=membership.school,
            approved=False,
        )
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)
