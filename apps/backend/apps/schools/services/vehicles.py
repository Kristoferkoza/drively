from ..models import SchoolVehicleStatus


def deactivate_school_vehicle(vehicle):
    vehicle.status = SchoolVehicleStatus.RETIRED
    vehicle.is_active = False
    vehicle.save(update_fields=["status", "is_active", "updated_at"])
    return vehicle
