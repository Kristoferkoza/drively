"""Staff panel filtering helpers."""

from ..models import SchoolStaffMembershipStatus
from ..permissions import get_role_attributes, normalize_work_permissions, resolve_role_slug
from .object_scope import has_school_wide_scope

# Roles the "Rola" filter accepts (QA-WEB-036). Membership role is derived from
# permissions (see ``resolve_role_slug``), never from the free-text `position`
# field: nothing in the panel writes that field, so filtering on it always
# returned zero results for a team built through the product's own approval
# flow. An unrecognised value (including the legacy "admin", which never
# matched a real role either) is treated as "no filter", the same fallback the
# old text-matching dict used for a value it didn't recognise.
STAFF_ROLE_SLUGS = frozenset({"instructor", "office", "manager", "owner"})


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


def matches_staff_role(membership, role):
    """Whether ``membership``'s derived role matches ``role``.

    ``role`` is expected to be one of ``STAFF_ROLE_SLUGS``; any other value
    (including an empty one) never matches, which the caller treats as "no
    filter" rather than "zero results" - see ``STAFF_ROLE_SLUGS``.
    """
    return resolve_role_slug(membership.permissions) == role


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

    Unlike the enrollment scope, there is no branch tier here: a membership is
    not "in" a branch the way a course is, and narrowing the office's view of
    the team by branch is a policy nobody has decided. Anything the role
    vocabulary does not describe keeps what ``staff:view`` has always meant,
    fail-closed belongs to a role with an empty scope, not to the absence of a
    role.
    """
    if has_school_wide_scope(membership):
        return queryset
    if get_role_attributes(membership)["is_instructor"]:
        return queryset.filter(pk=membership.pk)
    return queryset
