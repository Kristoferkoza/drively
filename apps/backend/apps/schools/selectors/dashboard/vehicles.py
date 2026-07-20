"""Vehicle-related dashboard selectors."""

from ...capabilities import permissions_have_capability
from ...models import SchoolVehicle, SchoolVehicleStatus


def get_school_dashboard_vehicles(school, permissions):
    if not permissions_have_capability(permissions, "vehicles:view"):
        return {
            "allCount": 0,
            "availableCount": 0,
            "inServiceCount": 0,
            "retiredCount": 0,
        }

    vehicles = SchoolVehicle.objects.filter(school=school)
    return {
        "allCount": vehicles.count(),
        "availableCount": vehicles.filter(status=SchoolVehicleStatus.ACTIVE).count(),
        "inServiceCount": vehicles.filter(status=SchoolVehicleStatus.SERVICE).count(),
        "retiredCount": vehicles.filter(status=SchoolVehicleStatus.RETIRED).count(),
    }
