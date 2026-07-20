"""Staff-related dashboard selectors."""

from ...capabilities import permissions_have_capability
from ...models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)


def get_school_dashboard_staff(school, permissions):
    if not permissions_have_capability(permissions, "staff:view"):
        return {
            "totalCount": 0,
            "presentCount": 0,
            "absentCount": 0,
            "pendingCount": 0,
        }

    memberships = SchoolStaffMembership.objects.filter(school=school)
    can_manage_staff = permissions_have_capability(permissions, "staff:manage")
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
