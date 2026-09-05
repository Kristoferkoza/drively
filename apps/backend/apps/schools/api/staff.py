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
    Branch,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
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
from ..selectors.branch_scope import get_requested_branch_uuid
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.staff import (
    STAFF_SCOPE_VALUES,
    apply_staff_scope,
    get_membership_audit_entries,
    get_staff_member_status,
    has_full_staff_access,
)
from ..selectors.staff_workload import (
    WEEK_LENGTH_DAYS,
    build_instructor_workload_rows,
    resolve_week_start,
)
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
    """The membership a staff-card action is about, inside the caller's reach.

    Narrowed by ``apply_staff_scope`` exactly like the roster and the card: a
    branch admin lists the people posted to their branch, so anyone else's uuid
    appears on no screen of theirs and is not found here either. Until this
    existed the four routes below resolved the target by ``school`` alone, and
    a uuid was enough to edit, suspend and audit staff of another branch.

    The reach is a subquery because ``apply_staff_scope`` joins the branch table
    and de-duplicates, and PostgreSQL refuses ``FOR UPDATE`` on ``DISTINCT``.
    """
    reachable = apply_staff_scope(
        SchoolStaffMembership.objects.filter(school=membership.school),
        membership,
    ).values("pk")
    queryset = SchoolStaffMembership.objects.filter(pk__in=reachable).select_related("user")
    if for_update:
        queryset = queryset.select_for_update(of=("self",))
    return get_object_or_404(queryset, user__uuid=staff_uuid)


def _staff_scope_sort_key(membership):
    return (
        _STAFF_SCOPE_SORT_RANK.get(membership.data_scope, len(_STAFF_SCOPE_SORT_RANK)),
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
                data_scope=SchoolStaffDataScope.BRANCHES,
                branches__uuid=branch_uuid,
            )

        search = (request.query_params.get("search") or "").strip()
        if search:
            staff_memberships = staff_memberships.filter(
                Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(user__email__icontains=search)
            )

        # The scope filter is a plain column now. The role filter it replaces
        # had to be resolved in Python because the role was derived from the
        # JSON permission map (QA-WEB-036); a stored scope is something the
        # database can answer.
        scope = request.query_params.get("scope")
        if scope in STAFF_SCOPE_VALUES:
            staff_memberships = staff_memberships.filter(data_scope=scope)

        staff_status = get_staff_member_status(request.query_params.get("status") or "")
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(status__in=staff_status)

        access = request.query_params.get("access")
        access_filter_active = access in {"full", "limited"}
        sort_by = request.query_params.get("sortBy")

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
        granted = payload.validated_data.get("permissions")
        granted_scope = payload.validated_data.get("data_scope")
        granted_branch_uuids = payload.validated_data.get("branch_uuids")

        target = _get_staff_target(membership, staff_uuid, for_update=True)
        # Editing your own set is how an admin locks themselves out of their own
        # school with one click, and there is no second admin guaranteed to undo
        # it. Changing your own access is a different job than administering
        # someone else's.
        if target.pk == membership.pk:
            raise PermissionDenied("Nie możesz zmienić własnych uprawnień.")

        # Both halves are one decision, so the pair the card would leave behind
        # is judged before either half is written: a scope narrowed to own rows
        # next to a key that reaches the whole school is refused, whichever of
        # the two this request carries (QA-26).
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

        # Reach is written whenever the request carries either half of it. The
        # scope and the branch list are one decision made of two fields, so
        # gating the branch write on "did the scope change" silently dropped
        # every edit that only added or removed a branch, and skipped the
        # escalation check with it.
        if granted_scope is not None or granted_branch_uuids is not None:
            scope = granted_scope if granted_scope is not None else target.data_scope
            branches = (
                Branch.objects.filter(
                    school=membership.school,
                    uuid__in=granted_branch_uuids,
                )
                if granted_branch_uuids
                else Branch.objects.none()
            )
            # Nobody hands out more than they hold. Written directly rather
            # than through ``set_membership_permissions``, which owns the
            # permission map and its audit entry; the scope has its own field
            # and no separate audit action to reuse.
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

        target = _get_staff_target(membership, staff_uuid, for_update=True)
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
        target = _get_staff_target(membership, staff_uuid)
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


@extend_schema(responses=SchoolPermissionCatalogSerializer)
class SchoolPermissionCatalogView(APIView):
    """The declaration both clients draw the access card from.

    Groups, the view/manage pairs that render as one three-state control, and
    the deliberate cross-group implications. It is emitted rather than shipped
    with each client because a client carrying its own copy is a second
    statement of the same policy, and a drifted copy draws a checkbox that does
    not match the gate behind it. Same reasoning as `capabilities`.

    Not membership-specific: it describes the vocabulary, not one person's
    access. Gated on managing staff permissions all the same, since the only
    screen that needs it is the one behind that key.
    """

    def get(self, request, school_uuid):
        membership = get_staff_permissions_management_membership(request.user, school_uuid)
        # Active only: a closed branch is not somewhere to post a colleague, and
        # an existing assignment to one is a separate cleanup.
        branches = (
            Branch.objects.filter(school=membership.school, is_active=True)
            .order_by("name")
            .values("uuid", "name")
        )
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
