"""Staff panel filtering helpers."""

from django.db.models import Q

from ..models import SchoolStaffMembershipStatus
from ..models.choices import SchoolStaffDataScope
from ..permissions import normalize_work_permissions

# What the roster's access filter accepts. It used to offer four derived roles
# (QA-WEB-036), which were guesses read back out of the permission map and could
# flip because somebody was granted one unrelated key. The stored scope is the
# only short, true answer the roster has about a person, so it is what the
# filter offers. An unrecognised value is treated as "no filter" rather than
# "zero results", the same fallback the role filter used.
STAFF_SCOPE_VALUES = frozenset(SchoolStaffDataScope.values)


def get_staff_member_status(value):
    """The set of membership statuses the "status" query param resolves to.

    Returns a set, not a single value: the list badge collapses ``suspended``
    and ``revoked`` into the same "Nieaktywny" label (QA-WEB-041), so the
    "Nieaktywni" filter has to match both, not just the reversible one. A
    caller filters with ``status__in``.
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

    ``scope`` is expected to be one of ``STAFF_SCOPE_VALUES``; any other value
    (including an empty one) never matches, which the caller treats as "no
    filter" rather than "zero results".
    """
    return membership.data_scope == scope


def get_membership_audit_entries(membership):
    """The accountability trail for one staff membership (QA-WEB-043).

    Newest first (the model's own default ordering), with the actor
    preloaded: every entry names who acted, so the list view would otherwise
    run one query per row.
    """
    return membership.audit_log.select_related("actor")


def apply_staff_scope(queryset, membership):
    """Narrow an already school-scoped staff queryset to ``membership`` (KAD-02).

    Least privilege: running the school means seeing the team, teaching in it
    does not. An instructor without office standing reaches exactly one row,
    their own, instead of every colleague's contact data behind the single
    ``canViewStaff`` key.

    A membership *is* in a branch, through ``SchoolStaffMembership.branches``,
    which is the field the branch's "team" page already lists staff by, so the
    branch tier applies here as it does elsewhere: someone scoped to a branch
    sees that branch's team and themselves.

    The final ``return queryset`` this replaces was a fail-open. It handed every
    colleague's phone number, medical-exam dates and student list to anyone
    holding ``canViewStaff`` whose permission map the role vocabulary happened
    not to describe, which after the roles are gone is simply everyone.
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
