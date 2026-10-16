from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.day_bounds import week_start_for
from apps.common.exceptions import StaleWrite, is_stale_write
from apps.common.query_serializers import PagedQuerySerializer, read_query

from ..models import (
    SchoolStaffMembershipStatus,
)
from ..selectors.staff import (
    get_membership_audit_entries,
)
from ..selectors.staff_workload import (
    WEEK_LENGTH_DAYS,
    build_instructor_workload_rows,
    sort_workload_rows,
)
from ..serializers.queries import StaffWorkloadQuerySerializer
from ..serializers.staff.audit import SchoolStaffMembershipAuditListSerializer
from ..serializers.staff.members import (
    SchoolStaffCertificatesUpdateSerializer,
    SchoolStaffMembershipStatusSerializer,
    SchoolStaffMembershipStatusUpdateSerializer,
    SchoolStaffTeachingUpdateSerializer,
)
from ..serializers.staff.workload import SchoolStaffWorkloadResponseSerializer
from ..services.membership import (
    lock_active_school_memberships,
    set_membership_teaching,
    transition_membership_status,
)
from .memberships import (
    get_staff_list_membership,
    get_staff_management_membership,
    get_staff_permissions_management_membership,
)
from .staff import _get_staff_target

_CERTIFICATE_FIELD_MAP = {
    "medicalExamValidUntil": "medical_exam_valid_until",
    "psychologicalExamValidUntil": "psychological_exam_valid_until",
    "instructorLicenceValidUntil": "instructor_licence_valid_until",
}


@extend_schema(
    request=SchoolStaffCertificatesUpdateSerializer,
    responses=SchoolStaffCertificatesUpdateSerializer,
)
class SchoolStaffCertificatesView(APIView):
    """Record the teaching-eligibility deadlines the staff card alerts on.

    A compliance record rather than a grant, so recording your own date is allowed and a solo owner-instructor school can keep it current.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffCertificatesUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        target = _get_staff_target(membership, staff_uuid, for_update=True)
        if is_stale_write(payload.validated_data.get("expectedUpdatedAt"), target.updated_at):
            raise StaleWrite

        update_fields = []
        for api_field, model_field in _CERTIFICATE_FIELD_MAP.items():
            setattr(target, model_field, payload.validated_data[api_field])
            update_fields.append(model_field)
        target.save(update_fields=[*update_fields, "updated_at"])

        return Response(
            {
                api_field: getattr(target, model_field)
                for api_field, model_field in _CERTIFICATE_FIELD_MAP.items()
            },
        )


@extend_schema(
    request=SchoolStaffTeachingUpdateSerializer,
    responses=SchoolStaffTeachingUpdateSerializer,
)
class SchoolStaffTeachingView(APIView):
    """Record which categories an instructor teaches and their instructor record number.

    Scheduling and assignment offer an instructor only for categories on this list, and a lesson card cannot be completed without the number. Editing your own is allowed, since a new school's owner is often its only instructor.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_management_membership(request.user, school_uuid)
        payload = SchoolStaffTeachingUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        target = _get_staff_target(membership, staff_uuid, for_update=True)
        if is_stale_write(payload.validated_data.get("expectedUpdatedAt"), target.updated_at):
            raise StaleWrite
        set_membership_teaching(
            target,
            categories=payload.validated_data["categories"],
            instructor_record_number=payload.validated_data["instructorRecordNumber"],
            actor=request.user,
        )

        return Response(
            {
                "categories": target.categories,
                "instructorRecordNumber": target.instructor_record_number,
            },
        )


# Reason recorded on the membership audit trail for each target status, one
# sentence a school owner reading the history can act on without also reading
# the enum.
_STATUS_CHANGE_REASONS = {
    SchoolStaffMembershipStatus.ACTIVE: "Przywrócono aktywność członkostwa w panelu kadry.",
    SchoolStaffMembershipStatus.SUSPENDED: "Zawieszono członkostwo w panelu kadry.",
    SchoolStaffMembershipStatus.REVOKED: "Zakończono członkostwo w panelu kadry.",
}


@extend_schema(
    request=SchoolStaffMembershipStatusUpdateSerializer,
    responses=SchoolStaffMembershipStatusSerializer,
)
class SchoolStaffStatusView(APIView):
    """Suspend, restore or revoke a membership from the staff card.

    Same gate and self-edit guard as the permission editor: it narrows access either way.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffMembershipStatusUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        to_status = payload.validated_data["status"]

        lock_active_school_memberships(membership.school_id)
        target = _get_staff_target(membership, staff_uuid, for_update=True)
        if target.pk == membership.pk:
            raise PermissionDenied(
                "Nie możesz zmienić statusu własnego członkostwa.", code="own_status_locked"
            )

        transition_membership_status(
            target,
            to_status,
            actor=request.user,
            reason=_STATUS_CHANGE_REASONS.get(to_status, ""),
        )
        return Response({"status": target.status})


@extend_schema(responses=SchoolStaffMembershipAuditListSerializer)
class SchoolStaffMembershipAuditView(APIView):
    """Read the accountability trail behind a staff card.

    Gated like the mutations it records, because they are who the question is for.
    """

    def get(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        target = _get_staff_target(membership, staff_uuid)
        entries = get_membership_audit_entries(target)
        total_count = entries.count()
        query = read_query(PagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
        serializer = SchoolStaffMembershipAuditListSerializer(
            {
                "items": list(entries[offset : offset + limit]),
                "totalCount": total_count,
            }
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolStaffWorkloadResponseSerializer)
class SchoolStaffWorkloadView(APIView):
    """Weekly instructor workload: free hours, queue and categories.

    See ``apps.schools.selectors.staff_workload`` for metric definitions.
    """

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        query = read_query(StaffWorkloadQuerySerializer, request)
        week_start = week_start_for(query.get("weekStart") or timezone.localdate())
        rows = sort_workload_rows(
            build_instructor_workload_rows(membership=membership, week_start=week_start),
            query.get("sortBy"),
        )
        serializer = SchoolStaffWorkloadResponseSerializer(
            {
                "weekStart": week_start,
                "weekEnd": week_start + timedelta(days=WEEK_LENGTH_DAYS - 1),
                "items": rows,
            }
        )
        return Response(serializer.data)
