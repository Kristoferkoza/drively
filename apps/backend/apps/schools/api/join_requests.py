from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import (
    EMPTY_WORK_PERMISSIONS,
    WORK_PERMISSION_LABELS,
    WORK_PERMISSION_PRESET_LABELS,
    WORK_PERMISSION_PRESETS,
)
from ..serializers.staff.join_requests import (
    SchoolStaffJoinRequestApproveSerializer,
    SchoolStaffJoinRequestCreateSerializer,
    SchoolStaffJoinRequestSerializer,
)
from ..services.membership import (
    set_membership_permissions,
    transition_membership_status,
)
from .memberships import get_staff_join_request_management_membership


class SchoolStaffJoinRequestCreateView(APIView):
    permission_classes = (IsAuthenticated,)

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


class SchoolStaffJoinRequestListView(APIView):
    permission_classes = (IsAuthenticated,)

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


def reject_permission_escalation(approver, granted):
    """Nobody hands out access they do not hold themselves.

    The approve gate is ``staff:manage``, which a membership can hold without
    holding finances or settings. Without this check that membership could
    register a second account, join with the school code, approve it as the
    owner preset, and walk in through the door it just built. The join code is a
    shared secret precisely because it grants nothing on its own; an approval
    that can exceed the approver would give it teeth again.
    """
    approver_permissions = approver.permissions or {}
    exceeded = [
        key for key, value in granted.items() if value and not approver_permissions.get(key)
    ]
    if not exceeded:
        return

    names = ", ".join(WORK_PERMISSION_LABELS.get(key, key) for key in exceeded)
    raise PermissionDenied(
        f"Nie możesz nadać uprawnień, których sam nie masz: {names}.",
    )


class SchoolStaffJoinRequestApproveView(APIView):
    permission_classes = (IsAuthenticated,)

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
        # transaction — never before someone chose them.
        staff_membership, _ = SchoolStaffMembership.objects.get_or_create(
            user=join_request.user,
            school=join_request.school,
            defaults={
                "permissions": EMPTY_WORK_PERMISSIONS,
                "status": SchoolStaffMembershipStatus.PENDING,
            },
        )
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
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


class SchoolStaffJoinRequestRejectView(APIView):
    permission_classes = (IsAuthenticated,)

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
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)
