from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..models.choices import SchoolStaffDataScope
from ..permissions import (
    EMPTY_WORK_PERMISSIONS,
    WORK_PERMISSION_PRESET_LABELS,
    WORK_PERMISSION_PRESETS,
)
from ..selectors.common import get_pending_join_requests
from ..serializers.staff.join_requests import (
    MySchoolStaffJoinRequestSerializer,
    SchoolStaffJoinRequestApproveSerializer,
    SchoolStaffJoinRequestCreateSerializer,
    SchoolStaffJoinRequestSerializer,
)
from ..services.join_request_notifications import (
    notify_user_about_join_request_decision,
)
from ..services.membership import (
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

    Before this, ``join-requests/`` only accepted a ``POST``: the screen that
    submits a code has no way to learn its own request is still pending, so it
    resets to the empty form as if nothing had happened (QA-WEB-042). ``GET``
    answers that with the caller's own pending requests, scoped by ``user``
    alone - ``SchoolStaffJoinRequest`` carries no row level security policy
    (unlike ``SchoolStaffMembership``), so no scope bootstrap is needed here.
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
        join_request = serializer.save()
        response_status = (
            status.HTTP_201_CREATED
            if getattr(serializer, "request_created", True)
            else status.HTTP_200_OK
        )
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
        join_requests = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            )
            .select_related("user")
            .order_by("-requested_at")
        )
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
            SchoolStaffJoinRequest.objects.select_for_update().select_related(
                "school",
                "user",
            ),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        # Created with nothing: a pending membership is a placeholder, and the
        # permissions arrive with the approval that follows in this same
        # transaction, never before someone chose them.
        staff_membership, _ = SchoolStaffMembership.objects.get_or_create(
            user=join_request.user,
            school=join_request.school,
            defaults={
                "permissions": EMPTY_WORK_PERMISSIONS,
                "status": SchoolStaffMembershipStatus.PENDING,
                "data_scope": SchoolStaffDataScope.OWN,
            },
        )
        # The reach follows the preset, never a default: an instructor lands
        # with their own rows, a front-desk or owner preset with the approver's
        # reach, because those keys read the whole school and ``OWN`` next to
        # them is the contradiction the card refuses (QA-26). Widening or
        # narrowing later stays a deliberate edit on the access card.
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
            SchoolStaffJoinRequest.objects.select_for_update().select_related("user"),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        join_request.reject(request.user)
        notify_user_about_join_request_decision(
            join_request,
            school=membership.school,
            approved=False,
        )
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)
