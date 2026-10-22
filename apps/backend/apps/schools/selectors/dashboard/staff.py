"""Staff-related dashboard selectors."""

from django.db.models import Count, Q

from ...capabilities import has_capability
from ...models import (
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from .tile_gate import dashboard_tile


@dashboard_tile(
    "staff:view",
    empty={"totalCount": 0, "presentCount": 0, "absentCount": 0, "pendingCount": 0},
)
def get_school_dashboard_staff(membership):
    present = Q(status=SchoolStaffMembershipStatus.ACTIVE)
    counts = SchoolStaffMembership.objects.filter(school=membership.school).aggregate(
        totalCount=Count("id"),
        presentCount=Count("id", filter=present),
        absentCount=Count("id", filter=~present),
    )
    counts["pendingCount"] = (
        SchoolStaffJoinRequest.objects.filter(
            school=membership.school,
            status=SchoolStaffJoinRequestStatus.PENDING,
        ).count()
        if has_capability(membership, "staff:manage")
        else 0
    )
    return counts
