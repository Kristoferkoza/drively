from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.day_bounds import week_start_for
from apps.common.query_serializers import PagedQuerySerializer, read_query
from apps.common.search import filter_by_words

from ..models import (
    SchoolStaffMembershipStatus,
)
from ..models.choices import SchoolStaffDataScope
from ..permissions import (
    STAFF_MANAGE_PERMISSION_KEYS,
    WORK_PERMISSION_GROUPS,
    WORK_PERMISSION_IMPLICATIONS,
    WORK_PERMISSION_LABELS,
    WORK_PERMISSION_PAIR_LABELS,
    WORK_PERMISSION_PAIRS,
    has_any_work_permission,
    normalize_work_permissions,
)
from ..selectors.branches import get_active_branch_options, get_school_branches_by_uuid
from ..selectors.staff import (
    STAFF_SCOPE_VALUES,
    count_pending_staff_join_requests,
    get_membership_audit_entries,
    get_school_staff_roster,
    get_staff_detail_queryset,
    get_staff_member_status,
    get_staff_target_queryset,
    has_full_staff_access,
)
from ..selectors.staff_workload import (
    WEEK_LENGTH_DAYS,
    build_instructor_workload_rows,
)
from ..serializers.queries import StaffListQuerySerializer, StaffWorkloadQuerySerializer
from ..serializers.staff.audit import SchoolStaffMembershipAuditListSerializer
from ..serializers.staff.members import (
    SchoolPermissionCatalogSerializer,
    SchoolStaffCertificatesUpdateSerializer,
    SchoolStaffDetailSerializer,
    SchoolStaffListResponseSerializer,
    SchoolStaffMembershipStatusSerializer,
    SchoolStaffMembershipStatusUpdateSerializer,
    SchoolStaffPermissionsUpdateSerializer,
)
from ..serializers.staff.workload import SchoolStaffWorkloadResponseSerializer
from ..services.membership import (
    lock_active_school_memberships,
    reject_data_scope_escalation,
    reject_permission_escalation,
    reject_scope_contradiction,
    set_membership_permissions,
    transition_membership_status,
)
from .memberships import (
    get_staff_list_membership,
    get_staff_permissions_management_membership,
)

# Widest reach first, which is the order a school owner scans the roster in:
# who speaks for the whole school, who for a branch, who only for themselves.
_STAFF_SCOPE_SORT_RANK = {"school": 0, "branches": 1, "own": 2}


def _get_staff_target(membership, staff_uuid, *, for_update=False):
    return get_object_or_404(
        get_staff_target_queryset(membership, for_update=for_update),
        user__uuid=staff_uuid,
    )


def _staff_scope_sort_key(membership):
    return (
        _STAFF_SCOPE_SORT_RANK.get(membership.data_scope, len(_STAFF_SCOPE_SORT_RANK)),
        (membership.user.last_name or "").lower(),
        (membership.user.first_name or "").lower(),
        (membership.user.email or "").lower(),
    )


@extend_schema_view(
    get=extend_schema(
        operation_id="v1_schools_memberships_staff_list",
        responses=SchoolStaffListResponseSerializer,
    )
)
class SchoolStaffListView(APIView):

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        staff_memberships = get_school_staff_roster(membership)

        # Who was assigned to the branch, not who can reach it: a school-wide
        # membership reaches every branch and would staff them all. Same
        # reading as `SchoolBranchSerializer.staffCount`.
        query = read_query(StaffListQuerySerializer, request)
        branch_uuid = query.get("branch")
        if branch_uuid is not None:
            staff_memberships = staff_memberships.filter(
                data_scope=SchoolStaffDataScope.BRANCHES,
                branches__uuid=branch_uuid,
            )

        staff_memberships = filter_by_words(
            staff_memberships,
            query.get("search"),
            ("user__first_name", "user__last_name", "user__email"),
        )

        # A stored column, so the database answers it. The role filter this
        # replaced had to be resolved in Python from the JSON permission map.
        scope = query.get("scope")
        if scope in STAFF_SCOPE_VALUES:
            staff_memberships = staff_memberships.filter(data_scope=scope)

        staff_status = get_staff_member_status(query.get("status") or "")
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(status__in=staff_status)

        access = query.get("access")
        access_filter_active = access in {"full", "limited"}
        sort_by = query.get("sortBy")
        offset, limit = query["offset"], query["limit"]

        # What still cannot be done in SQL: the access filter reads the JSON map,
        # and the scope sort order is widest-first rather than alphabetical.
        if access_filter_active or sort_by == "scope":
            memberships = list(staff_memberships)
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
            elif sort_by == "scope":
                memberships.sort(key=_staff_scope_sort_key)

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
            items = list(staff_memberships[offset : offset + limit])

        permissions = membership.permissions or {}
        can_manage_staff = has_any_work_permission(
            permissions,
            STAFF_MANAGE_PERMISSION_KEYS,
        )
        pending_requests_count = (
            count_pending_staff_join_requests(membership.school) if can_manage_staff else 0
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
            get_staff_detail_queryset(membership, now),
            user__uuid=staff_uuid,
        )
        serializer = SchoolStaffDetailSerializer(staff_member)
        return Response(serializer.data)


@extend_schema(
    request=SchoolStaffPermissionsUpdateSerializer, responses=SchoolStaffDetailSerializer
)
class SchoolStaffPermissionsView(APIView):
    """Edit an existing membership's permissions."""

    @transaction.atomic
    def patch(self, request, school_uuid, staff_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        payload = SchoolStaffPermissionsUpdateSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        granted = payload.validated_data.get("permissions")
        granted_scope = payload.validated_data.get("data_scope")
        granted_branch_uuids = payload.validated_data.get("branch_uuids")

        lock_active_school_memberships(membership.school_id)
        target = _get_staff_target(membership, staff_uuid, for_update=True)
        # Editing your own set is how an admin locks themselves out with one
        # click, and no second admin is guaranteed to undo it.
        if target.pk == membership.pk:
            raise PermissionDenied(
                "Nie możesz zmienić własnych uprawnień.", code="own_permissions_locked"
            )

        # Both halves are one decision, so the pair is judged before either is
        # written, whichever of the two this request happens to carry.
        reject_scope_contradiction(
            granted if granted is not None else target.permissions,
            granted_scope if granted_scope is not None else target.data_scope,
        )

        if granted is not None:
            reject_permission_escalation(membership, granted)
            set_membership_permissions(
                target,
                granted,
                actor=request.user,
                reason="Zmieniono uprawnienia pracownika w panelu kadry.",
            )

        # Either half writes the reach: gating the branch list on a scope change
        # dropped every edit that only moved a branch, and skipped its check too.
        if granted_scope is not None or granted_branch_uuids is not None:
            scope = granted_scope if granted_scope is not None else target.data_scope
            branches = get_school_branches_by_uuid(membership.school, granted_branch_uuids)
            # Nobody hands out more than they hold. Written directly, because
            # the permission service owns the map and the scope has its own field.
            reject_data_scope_escalation(
                membership,
                scope,
                list(branches.values_list("id", flat=True)),
            )
            if scope != target.data_scope:
                target.data_scope = scope
                target.save(update_fields=["data_scope", "updated_at"])

            if scope == SchoolStaffDataScope.BRANCHES:
                target.branches.set(branches)
            else:
                # Anything wider or narrower than "these branches" has no branch
                # list, so a stale one is cleared rather than left to reappear.
                target.branches.clear()

        return Response(
            {
                "permissions": normalize_work_permissions(target.permissions),
                "dataScope": target.data_scope,
            }
        )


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
        week_start = week_start_for(
            read_query(StaffWorkloadQuerySerializer, request).get("weekStart")
            or timezone.localdate()
        )
        rows = build_instructor_workload_rows(membership=membership, week_start=week_start)
        serializer = SchoolStaffWorkloadResponseSerializer(
            {
                "weekStart": week_start,
                "weekEnd": week_start + timedelta(days=WEEK_LENGTH_DAYS - 1),
                "items": rows,
            }
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolPermissionCatalogSerializer)
class SchoolPermissionCatalogView(APIView):
    """The declaration both clients draw the access card from.

    Emitted rather than shipped per client, because a drifted copy draws a checkbox that does not match the gate behind it.
    """

    def get(self, request, school_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        branches = get_active_branch_options(membership.school)
        return Response(
            SchoolPermissionCatalogSerializer(
                {
                    "groups": [
                        {
                            "key": group["key"],
                            "label": group["label"],
                            "pairs": [
                                {
                                    "key": pair,
                                    "label": WORK_PERMISSION_PAIR_LABELS[pair],
                                    "viewKey": WORK_PERMISSION_PAIRS[pair][0],
                                    "manageKey": WORK_PERMISSION_PAIRS[pair][1],
                                }
                                for pair in group["pairs"]
                            ],
                            "flags": [
                                {"key": key, "label": WORK_PERMISSION_LABELS[key]}
                                for key in group["flags"]
                            ],
                        }
                        for group in WORK_PERMISSION_GROUPS
                    ],
                    "implications": [
                        {
                            "when": entry["when"],
                            "group": entry["group"],
                            "label": entry["label"],
                            "via": WORK_PERMISSION_LABELS[entry["when"]],
                        }
                        for entry in WORK_PERMISSION_IMPLICATIONS
                    ],
                    "branches": list(branches),
                }
            ).data
        )
