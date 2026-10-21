from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import StaleWrite, is_stale_write
from apps.common.query_serializers import read_query

from ..capabilities import has_capability
from ..models import SchoolStaffDataScope
from ..permissions import (
    WORK_PERMISSION_GROUPS,
    WORK_PERMISSION_IMPLICATIONS,
    WORK_PERMISSION_LABELS,
    WORK_PERMISSION_PAIR_LABELS,
    WORK_PERMISSION_PAIRS,
    normalize_work_permissions,
)
from ..selectors.branches import get_active_branch_options, get_school_branches_by_uuid
from ..selectors.staff import (
    count_pending_staff_join_requests,
    get_staff_detail_queryset,
    get_staff_list_page,
    get_staff_target_queryset,
)
from ..serializers.queries import StaffListQuerySerializer
from ..serializers.staff.members import (
    SchoolPermissionCatalogSerializer,
    SchoolStaffDetailSerializer,
    SchoolStaffListResponseSerializer,
    SchoolStaffPermissionsResponseSerializer,
    SchoolStaffPermissionsUpdateSerializer,
)
from ..services.membership import (
    lock_active_school_memberships,
    reject_data_scope_escalation,
    reject_permission_escalation,
    reject_scope_contradiction,
    set_membership_permissions,
)
from .memberships import (
    get_staff_list_membership,
    get_staff_permissions_management_membership,
)


def _get_staff_target(membership, staff_uuid, *, for_update=False):
    return get_object_or_404(
        get_staff_target_queryset(membership, for_update=for_update),
        user__uuid=staff_uuid,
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
        items, total_count = get_staff_list_page(
            membership, read_query(StaffListQuerySerializer, request)
        )
        pending_requests_count = (
            count_pending_staff_join_requests(membership.school)
            if has_capability(membership, "staff:manage")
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
            get_staff_detail_queryset(membership, now),
            user__uuid=staff_uuid,
        )
        serializer = SchoolStaffDetailSerializer(staff_member, context={"reader": membership})
        return Response(serializer.data)


@extend_schema(
    request=SchoolStaffPermissionsUpdateSerializer,
    responses=SchoolStaffPermissionsResponseSerializer,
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
        if is_stale_write(payload.validated_data.get("expectedUpdatedAt"), target.updated_at):
            raise StaleWrite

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
                reason="Zmieniono uprawnienia pracownika.",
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
            branch_ids = (
                set(branches.values_list("id", flat=True))
                if scope == SchoolStaffDataScope.BRANCHES
                else set()
            )
            # The branch list lives off the row, so a change to it moves `updated_at` itself.
            if scope != target.data_scope or branch_ids != set(
                target.branches.values_list("id", flat=True)
            ):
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
