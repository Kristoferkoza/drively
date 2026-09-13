"""Staff panel filtering helpers."""

from django.db.models import Q

from ..models import SchoolStaffMembershipStatus
from ..models.choices import SchoolStaffDataScope
from ..permissions import normalize_work_permissions

# What the roster's access filter accepts: the stored scope is the only short,
# true answer the roster has about a person, and an unrecognised value means
# "no filter" rather than "zero results".
STAFF_SCOPE_VALUES = frozenset(SchoolStaffDataScope.values)


def get_staff_member_status(value):
    """The set of membership statuses the "status" query param resolves to.

    A set, because the badge collapses ``suspended`` and ``revoked`` into one label and the filter has to match both.
    """
    if value in {"active", "ACTIVE"}:
        return {SchoolStaffMembershipStatus.ACTIVE}
    if value in {"inactive", "blocked", "INACTIVE", "BLOCKED"}:
        return {SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.REVOKED}
    return None


def has_full_staff_access(permissions):
    normalized_permissions = normalize_work_permissions(permissions)
    return all(normalized_permissions.values())


def matches_staff_scope(membership, scope):
    """Whether ``membership``'s stored data scope equals ``scope``.

    Anything outside ``STAFF_SCOPE_VALUES`` never matches, which the caller reads as "no filter".
    """
    return membership.data_scope == scope


def get_membership_audit_entries(membership):
    """The accountability trail for one staff membership.

    The actor is preloaded because every entry names who acted, so the list would run one query per row.
    """
    return membership.audit_log.select_related("actor")


def apply_staff_scope(queryset, membership):
    """Narrow an already school-scoped staff queryset to ``membership``.

    Least privilege: running the school means seeing the team and teaching in it does not, so an instructor without office standing reaches their own row and a branch-scoped member their branch's team.
    """
    if membership is None:
        return queryset.none()

    scope = getattr(membership, "data_scope", SchoolStaffDataScope.OWN)
    if scope == SchoolStaffDataScope.SCHOOL:
        return queryset

    reach = Q(pk=membership.pk)
    if scope == SchoolStaffDataScope.BRANCHES:
        branch_ids = list(membership.branches.values_list("id", flat=True))
        if branch_ids:
            reach |= Q(branches__in=branch_ids)

    return queryset.filter(reach).distinct()
