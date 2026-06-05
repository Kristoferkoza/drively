"""Vehicle-related dashboard selectors."""

from ...models import SchoolVehicle, SchoolVehicleStatus
from ...permissions import VEHICLE_VIEW_PERMISSION_KEYS, has_any_work_permission


def get_school_dashboard_vehicles(school, permissions):
    if not has_any_work_permission(permissions, VEHICLE_VIEW_PERMISSION_KEYS):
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
