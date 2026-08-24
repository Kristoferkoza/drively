from datetime import timedelta

from django.db import transaction
from django.db.models import Prefetch, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import (
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import (
    STAFF_MANAGE_PERMISSION_KEYS,
    has_any_work_permission,
    normalize_work_permissions,
    resolve_role_slug,
)
from ..selectors.branch_scope import get_requested_branch_uuid
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.staff import (
    STAFF_ROLE_SLUGS,
    apply_staff_scope,
    get_membership_audit_entries,
    get_staff_member_status,
    has_full_staff_access,
    matches_staff_role,
)
from ..selectors.staff_workload import (
    WEEK_LENGTH_DAYS,
    build_instructor_workload_rows,
    resolve_week_start,
)
from ..serializers.staff.audit import SchoolStaffMembershipAuditListSerializer
from ..serializers.staff.members import (
    SchoolStaffCertificatesUpdateSerializer,
    SchoolStaffDetailSerializer,
    SchoolStaffListResponseSerializer,
    SchoolStaffMembershipStatusSerializer,
    SchoolStaffMembershipStatusUpdateSerializer,
    SchoolStaffPermissionsUpdateSerializer,
)
from ..serializers.staff.workload import SchoolStaffWorkloadResponseSerializer
from ..services.membership import (
    reject_permission_escalation,
    set_membership_permissions,
    transition_membership_status,
)
from .memberships import (
    get_staff_list_membership,
    get_staff_permissions_management_membership,
)

# Same precedence as ``resolve_role_slug``/``resolve_role_label``; a role
# nobody's permissions resolve to (``None``, "Dostęp niestandardowy") sorts
# last rather than raising on a missing key.
_STAFF_ROLE_SORT_RANK = {"owner": 0, "manager": 1, "office": 2, "instructor": 3}


def _staff_role_sort_key(membership):
    slug = resolve_role_slug(membership.permissions)
    return (
        _STAFF_ROLE_SORT_RANK.get(slug, len(_STAFF_ROLE_SORT_RANK)),
        (membership.user.last_name or "").lower(),
        (membership.user.first_name or "").lower(),
        (membership.user.email or "").lower(),
    )


@extend_schema(responses=SchoolStaffListResponseSerializer)
class SchoolStaffListView(APIView):

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        staff_memberships = apply_staff_scope(
            SchoolStaffMembership.objects.filter(school=membership.school)
            .select_related("user", "school")
            .order_by("user__last_name", "user__first_name", "user__email"),
            membership,
        )

        # "Who works at this branch" means who was assigned to it, not who can
        # reach it (AUD-03). A school-wide membership reaches every branch, so
        # counting it here would make each branch look staffed by people nobody
        # posted there - the same reading SchoolBranchSerializer.staffCount uses,
        # and the two must not drift apart.
        branch_uuid = get_requested_branch_uuid(request)
        if branch_uuid is not None:
            staff_memberships = staff_memberships.filter(
                all_branches=False,
                branches__uuid=branch_uuid,
            )

        search = (request.query_params.get("search") or "").strip()
        if search:
            staff_memberships = staff_memberships.filter(
                Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(user__email__icontains=search)
            )

        role = request.query_params.get("role")
        role_filter_active = role in STAFF_ROLE_SLUGS

        staff_status = get_staff_member_status(request.query_params.get("status") or "")
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(status__in=staff_status)

        access = request.query_params.get("access")
        access_filter_active = access in {"full", "limited"}
        sort_by = request.query_params.get("sortBy")

        # Role (and its "sortBy=role" sibling) can only be resolved in Python:
        # it is derived from the JSON `permissions` map (QA-WEB-036), not a
        # column the database can filter or order by directly. Falls back to
        # the same list-then-slice shape the access filter already used.
        if role_filter_active or access_filter_active or sort_by == "role":
            memberships = list(staff_memberships)
            if role_filter_active:
                memberships = [item for item in memberships if matches_staff_role(item, role)]
            if access_filter_active:
                memberships = [
                    item
                    for item in memberships
                    if has_full_staff_access(item.permissions or {}) == (access == "full")
                ]
            total_count = len(memberships)
            if sort_by == "name-desc":
                memberships.reverse()
            elif sort_by == "newest":
                memberships.sort(key=lambda item: item.created_at, reverse=True)
            elif sort_by == "role":
                memberships.sort(key=_staff_role_sort_key)

            offset = get_offset_query_param(request)
            limit = get_limit_query_param(request)
            items = memberships[offset : offset + limit]
        else:
            if sort_by == "name-desc":
                staff_memberships = staff_memberships.order_by(
                    "-user__last_name",
                    "-user__first_name",
                    "-user__email",
                )
            elif sort_by == "newest":
                staff_memberships = staff_memberships.order_by("-created_at")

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


@extend_schema(responses=SchoolStaffDetailSerializer)
class SchoolStaffDetailView(APIView):

    def get(self, request, school_uuid, staff_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        now = timezone.now()
        staff_member = get_object_or_404(
            apply_staff_scope(
                SchoolStaffMembership.objects.filter(school=membership.school),
                membership,
            )
            .select_related("user", "school")
            .prefetch_related(
                "branches",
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
            ),
            user__uuid=staff_uuid,
        )
        serializer = SchoolStaffDetailSerializer(staff_member)
        return Response(serializer.data)


@extend_schema(
    request=SchoolStaffPermissionsUpdateSerializer, responses=SchoolStaffDetailSerializer
)
class SchoolStaffPermissionsView(APIView):
    """Edit an existing membership's permissions (UST-01).

    Until now canManageStaffPermissions guarded nothing: permissions were
    written once at approval and no endpoint could change them, so the key hid a
    feature that did not exist. It is the gate here, which is the first time it
    defends a mutation.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffPermissionsUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        granted = payload.validated_data["permissions"]

        target = get_object_or_404(
            SchoolStaffMembership.objects.select_for_update().select_related("user"),
            school=membership.school,
            user__uuid=staff_uuid,
        )
        # Editing your own set is how an admin locks themselves out of their own
        # school with one click, and there is no second admin guaranteed to undo
        # it. Changing your own access is a different job than administering
        # someone else's.
        if target.pk == membership.pk:
            raise PermissionDenied("Nie możesz zmienić własnych uprawnień.")

        reject_permission_escalation(membership, granted)
        set_membership_permissions(
            target,
            granted,
            actor=request.user,
            reason="Zmieniono uprawnienia pracownika w panelu kadry.",
        )
        return Response({"permissions": normalize_work_permissions(target.permissions)})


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
    """Record the teaching-eligibility deadlines the staff card has always
    displayed and alerted on, but never let anyone write (QA-WEB-044).

    ``medical_exam_valid_until``, ``psychological_exam_valid_until`` and
    ``instructor_licence_valid_until`` have existed on the model, fed the
    operations-inbox alert and rendered on the card since L26-KAD-01. No
    endpoint ever accepted them, so the alert could never fire and the card's
    "termin nieodnotowany" read as the school's own oversight rather than a
    missing feature. Gated the same way as the permission and branch editors,
    because it lives on the same admin surface of the staff card, but unlike
    those two this is a compliance record, not an access grant: recording your
    own medical exam date cannot escalate your own access, so a solo
    owner-instructor school can keep it current without a second admin.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffCertificatesUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        target = get_object_or_404(
            SchoolStaffMembership.objects.select_for_update(),
            school=membership.school,
            user__uuid=staff_uuid,
        )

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


# Reason recorded on the membership audit trail for each target status, one
# sentence a school owner reading the history can act on without also reading
# the enum (QA-WEB-037).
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
    """Suspend, restore or revoke a membership from the staff card (QA-WEB-037).

    ``transition_membership_status`` (suspend/revoke, with its audit trail and
    mobile kill-switch) existed only for the join-request approval flow, so a
    school that parted ways with someone had no way to act on it except
    stripping every permission, which leaves that person an active member of
    the team. This is the first panel endpoint to call it directly, sharing
    the gate and the self-edit guard with the permission editor: narrowing
    someone's access is narrowing their access.
    """

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffMembershipStatusUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        to_status = payload.validated_data["status"]

        target = get_object_or_404(
            SchoolStaffMembership.objects.select_for_update().select_related("user"),
            school=membership.school,
            user__uuid=staff_uuid,
        )
        if target.pk == membership.pk:
            raise PermissionDenied("Nie możesz zmienić statusu własnego członkostwa.")

        transition_membership_status(
            target,
            to_status,
            actor=request.user,
            reason=_STATUS_CHANGE_REASONS.get(to_status, ""),
        )
        return Response({"status": target.status})


@extend_schema(responses=SchoolStaffMembershipAuditListSerializer)
class SchoolStaffMembershipAuditView(APIView):
    """Read the accountability trail a staff card promises but never showed
    (QA-WEB-043).

    ``SchoolStaffMembershipAudit`` has recorded every status and permission
    change since it was introduced, and the card's own copy ("Zmiana
    obowiazuje od razu i zostaje w historii czlonkostwa.") plus
    ``docs/features/school-staff.md`` both promise it back to the school, but
    nothing in ``api/``, ``selectors/`` or ``urls/`` ever read it: the
    promise had no screen behind it. Gated the same way as the two mutations
    it records, ``action:manage_staff_permissions``: the people who can
    change a colleague's access are the people the "kto mi to zabral"
    question is for.
    """

    def get(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        target = get_object_or_404(
            SchoolStaffMembership.objects.filter(school=membership.school),
            user__uuid=staff_uuid,
        )
        entries = get_membership_audit_entries(target)
        total_count = entries.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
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
        week_start = resolve_week_start(request.query_params.get("weekStart"))
        rows = build_instructor_workload_rows(membership=membership, week_start=week_start)
        serializer = SchoolStaffWorkloadResponseSerializer(
            {
                "weekStart": week_start,
                "weekEnd": week_start + timedelta(days=WEEK_LENGTH_DAYS - 1),
                "items": rows,
            }
        )
        return Response(serializer.data)
