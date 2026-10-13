"""Vehicle-related dashboard selectors."""

from ...capabilities import permissions_have_capability
from ..vehicles import count_scoped_fleet


def get_school_dashboard_vehicles(membership, permissions):
    if not permissions_have_capability(permissions, "vehicles:view"):
        return {
            "allCount": 0,
            "availableCount": 0,
            "inServiceCount": 0,
            "retiredCount": 0,
        }

    # The same count as the fleet report, so the hub tile and analytics agree.
    counts = count_scoped_fleet(membership)
    return {
        "allCount": counts["total"],
        "availableCount": counts["active"],
        "inServiceCount": counts["in_service"],
        "retiredCount": counts["retired"],
    }
