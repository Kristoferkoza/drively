"""Staff-related dashboard selectors."""

from ...models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ...permissions import (
    STAFF_MANAGE_PERMISSION_KEYS,
    STAFF_VIEW_PERMISSION_KEYS,
    has_any_work_permission,
)


def get_school_dashboard_staff(school, permissions):
    if not has_any_work_permission(permissions, STAFF_VIEW_PERMISSION_KEYS):
        return {
            "totalCount": 0,
            "presentCount": 0,
            "absentCount": 0,
            "pendingCount": 0,
        }

    memberships = SchoolStaffMembership.objects.filter(school=school)
    can_manage_staff = has_any_work_permission(
        permissions,
        STAFF_MANAGE_PERMISSION_KEYS,
    )
    return {
        "totalCount": memberships.count(),
        "presentCount": memberships.filter(
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).count(),
        "absentCount": memberships.exclude(
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).count(),
        "pendingCount": (
            SchoolStaffJoinRequest.objects.filter(
                school=school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        ),
    }
