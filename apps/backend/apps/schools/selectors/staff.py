"""Staff panel filtering helpers."""

from django.db.models import Q

from ..models import SchoolStaffMembershipStatus
from ..permissions import normalize_work_permissions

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
