"""Staff panel filtering helpers."""

from django.db.models import Q

from ..models import SchoolStaffMembershipStatus
from ..permissions import get_role_attributes, normalize_work_permissions
from .object_scope import has_school_wide_scope

STAFF_ROLE_FILTERS = {
    "instructor": Q(position__icontains="instruktor"),
    "office": Q(position__icontains="biuro"),
    "admin": Q(position__icontains="admin"),
    "owner": Q(position__icontains="właściciel") | Q(position__icontains="owner"),
    "manager": Q(position__icontains="manager") | Q(position__icontains="menedżer"),
}


def get_staff_member_status(value):
    if value in {"active", "ACTIVE"}:
        return SchoolStaffMembershipStatus.ACTIVE
    if value in {"inactive", "blocked", "INACTIVE", "BLOCKED"}:
        return SchoolStaffMembershipStatus.SUSPENDED
    return None


def has_full_staff_access(permissions):
    normalized_permissions = normalize_work_permissions(permissions)
    return all(normalized_permissions.values())


def apply_staff_scope(queryset, membership):
    """Narrow an already school-scoped staff queryset to ``membership`` (KAD-02).

    Least privilege: running the school means seeing the team, teaching in it
    does not. An instructor without office standing reaches exactly one row —
    their own — instead of every colleague's contact data behind the single
    ``canViewStaff`` key.

    Unlike the enrollment scope, there is no branch tier here: a membership is
    not "in" a branch the way a course is, and narrowing the office's view of
    the team by branch is a policy nobody has decided. Anything the role
    vocabulary does not describe keeps what ``staff:view`` has always meant —
    fail-closed belongs to a role with an empty scope, not to the absence of a
    role.
    """
    if has_school_wide_scope(membership):
        return queryset
    if get_role_attributes(membership)["is_instructor"]:
        return queryset.filter(pk=membership.pk)
    return queryset
