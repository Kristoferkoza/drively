from rest_framework.exceptions import ValidationError

from apps.common.exceptions import StaleWrite, is_stale_write

from ..models import SchoolVehicle, SchoolVehicleStatus
from .branches import resolve_creation_branch


def _vehicle_fields(data):
    status = data.get("status", SchoolVehicleStatus.ACTIVE)
    return {
        "brand": data["brand"],
        "model": data["model"],
        "year": data["year"],
        "transmission": data["transmission"],
        "status": status,
        "license_category": data["license_category"],
        "registration_number": data.get("registrationNumber", ""),
        "inspection_valid_until": data.get("inspectionValidUntil"),
        "insurance_valid_until": data.get("insuranceValidUntil"),
        "autocasco_valid_until": data.get("autocascoValidUntil"),
        "service_notes": data.get("serviceNotes", ""),
        "is_active": status == SchoolVehicleStatus.ACTIVE,
    }


def create_school_vehicle(membership, data):
    return SchoolVehicle.objects.create(
        school=membership.school,
        # Filed where the creator says rather than where they nominally
        # sit, through the resolver the enrolment and the office task use:
        # the school default can be a branch outside their own reach.
        branch=resolve_creation_branch(membership, data.get("branchUuid")),
        **_vehicle_fields(data),
    )


def update_school_vehicle(vehicle, data):
    # The create serializer is shared, so `branchUuid` is refused rather
    # than accepted and dropped: moving a vehicle is a separate decision and
    # a 200 ignoring an advertised field is the worse answer.
    if "branchUuid" in data:
        raise ValidationError(
            {
                "branchUuid": (
                    "Edycja pojazdu nie przenosi go między oddziałami. "
                    "Oddział wybiera się przy dodawaniu pojazdu."
                )
            },
            code="branch_change_forbidden",
        )
    if is_stale_write(data.get("expectedUpdatedAt"), vehicle.updated_at):
        raise StaleWrite
    for field, value in _vehicle_fields(data).items():
        setattr(vehicle, field, value)
    vehicle.save()
    return vehicle


def deactivate_school_vehicle(vehicle):
    vehicle.status = SchoolVehicleStatus.RETIRED
    vehicle.is_active = False
    vehicle.save(update_fields=["status", "is_active", "updated_at"])
    return vehicle
