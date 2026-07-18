from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import INSTRUCTOR_WORK_PERMISSIONS
from ..serializers.staff.join_requests import (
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


class SchoolStaffJoinRequestApproveView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            SchoolStaffJoinRequest.objects.select_for_update().select_related(
                "school",
                "user",
            ),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        staff_membership, created = SchoolStaffMembership.objects.get_or_create(
            user=join_request.user,
            school=join_request.school,
            defaults={
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "status": SchoolStaffMembershipStatus.PENDING,
            },
        )
        if not created and not staff_membership.permissions:
            set_membership_permissions(
                staff_membership,
                INSTRUCTOR_WORK_PERMISSIONS,
                actor=request.user,
                reason="Nadano domyślne uprawnienia instruktora przy akceptacji prośby.",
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
