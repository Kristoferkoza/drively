from datetime import timedelta

from django.db.models import Prefetch, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import (
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
)
from ..permissions import STAFF_MANAGE_PERMISSION_KEYS, has_any_work_permission
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.staff import STAFF_ROLE_FILTERS, get_staff_member_status, has_full_staff_access
from ..selectors.staff_workload import (
    WEEK_LENGTH_DAYS,
    build_instructor_workload_rows,
    resolve_week_start,
)
from ..serializers.staff.members import (
    SchoolStaffDetailSerializer,
    SchoolStaffListResponseSerializer,
)
from ..serializers.staff.workload import SchoolStaffWorkloadResponseSerializer
from .memberships import get_staff_list_membership


class SchoolStaffListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        staff_memberships = (
            SchoolStaffMembership.objects.filter(school=membership.school)
            .select_related("user", "school")
            .order_by("user__last_name", "user__first_name", "user__email")
        )

        search = (
            request.query_params.get("search") or request.query_params.get("szukaj") or ""
        ).strip()
        if search:
            staff_memberships = staff_memberships.filter(
                Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(user__email__icontains=search)
            )

        role = request.query_params.get("role") or request.query_params.get("rola")
        role_filter = STAFF_ROLE_FILTERS.get(role or "")
        if role_filter is not None:
            staff_memberships = staff_memberships.filter(role_filter)

        staff_status = get_staff_member_status(request.query_params.get("status") or "")
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(is_active=staff_status)

        access = request.query_params.get("access") or request.query_params.get("dostep")
        if access in {"full", "limited"}:
            memberships = list(staff_memberships)
            memberships = [
                item
                for item in memberships
                if has_full_staff_access(item.permissions or {}) == (access == "full")
            ]
            total_count = len(memberships)
            sort_by = request.query_params.get("sortBy") or request.query_params.get("sortowanie")
            if sort_by == "name-desc":
                memberships.reverse()
            elif sort_by == "newest":
                memberships.sort(key=lambda item: item.created_at, reverse=True)
            elif sort_by == "role":
                memberships.sort(key=lambda item: item.position.lower())

            offset = get_offset_query_param(request)
            limit = get_limit_query_param(request)
            items = memberships[offset : offset + limit]
        else:
            sort_by = request.query_params.get("sortBy") or request.query_params.get("sortowanie")
            if sort_by == "name-desc":
                staff_memberships = staff_memberships.order_by(
                    "-user__last_name",
                    "-user__first_name",
                    "-user__email",
                )
            elif sort_by == "newest":
                staff_memberships = staff_memberships.order_by("-created_at")
            elif sort_by == "role":
                staff_memberships = staff_memberships.order_by(
                    "position",
                    "user__last_name",
                    "user__first_name",
                    "user__email",
                )

            total_count = staff_memberships.count()
            offset = get_offset_query_param(request)
            limit = get_limit_query_param(request)
            items = list(staff_memberships[offset : offset + limit])

        permissions = membership.permissions or {}
        can_manage_staff = has_any_work_permission(
            permissions,
            STAFF_MANAGE_PERMISSION_KEYS,
        )
        pending_requests_count = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        )

        serializer = SchoolStaffListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "pendingRequestsCount": pending_requests_count,
            }
        )
        return Response(serializer.data)


class SchoolStaffDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, staff_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        now = timezone.now()
        staff_member = get_object_or_404(
            SchoolStaffMembership.objects.select_related("user", "school")
            .prefetch_related(
                Prefetch(
                    "availability_slots",
                    queryset=InstructorAvailabilitySlot.objects.order_by(
                        "date",
                        "weekday",
                        "starts_at",
                    ),
                    to_attr="prefetched_availability_slots",
                ),
                Prefetch(
                    "driving_lessons",
                    queryset=get_driving_lesson_queryset()
                    .filter(status=DrivingLessonStatus.SCHEDULED, starts_at__gte=now)
                    .order_by("starts_at", "id"),
                    to_attr="prefetched_upcoming_staff_lessons",
                ),
                Prefetch(
                    "driving_lessons",
                    queryset=get_driving_lesson_queryset()
                    .exclude(status=DrivingLessonStatus.SCHEDULED)
                    .order_by("-starts_at", "-id"),
                    to_attr="prefetched_staff_lesson_history",
                ),
            )
            .filter(school=membership.school),
            user__uuid=staff_uuid,
        )
        serializer = SchoolStaffDetailSerializer(staff_member)
        return Response(serializer.data)


class SchoolStaffWorkloadView(APIView):
    """Weekly instructor workload: free hours, queue and categories.

    See ``apps.schools.selectors.staff_workload`` for metric definitions.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        week_start = resolve_week_start(
            request.query_params.get("weekStart") or request.query_params.get("tydzien")
        )
        rows = build_instructor_workload_rows(school=membership.school, week_start=week_start)
        serializer = SchoolStaffWorkloadResponseSerializer(
            {
                "weekStart": week_start,
                "weekEnd": week_start + timedelta(days=WEEK_LENGTH_DAYS - 1),
                "items": rows,
            }
        )
        return Response(serializer.data)
