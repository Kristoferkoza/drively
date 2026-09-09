from datetime import timedelta
from typing import Any

from apps.schools.models import (
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)


def fleet(
    category: str,
    brand: str,
    model: str,
    year: int,
    count: int,
    *,
    transmission: str = VehicleTransmission.MANUAL,
) -> dict[str, Any]:
    return {
        "category": category,
        "brand": brand,
        "model": model,
        "year": year,
        "count": count,
        "transmission": transmission,
    }


def update_vehicle_state(
    *,
    school,
    registration_number: str,
    status: str,
    now,
    service_notes: str,
    inspection_days: int,
    insurance_days: int,
):
    SchoolVehicle.objects.filter(
        school=school,
        registration_number=registration_number,
    ).update(
        status=status,
        is_active=status == SchoolVehicleStatus.ACTIVE,
        inspection_valid_until=(now + timedelta(days=inspection_days)).date(),
        insurance_valid_until=(now + timedelta(days=insurance_days)).date(),
        service_notes=service_notes,
    )


def create_demo_vehicle_operations(*, school, now, plate_prefix, operations) -> None:
    """Put the fleet into the states the demo needs, per the school's profile.

    Plates are handed out in fleet order by the public seed, so an operation
    names its car by that position rather than by a registration number no
    other school has.
    """
    for operation in operations:
        update_vehicle_state(
            school=school,
            registration_number=f"{plate_prefix} {operation['number']:04d}",
            status=operation["status"],
            now=now,
            inspection_days=operation["inspection_days"],
            insurance_days=operation["insurance_days"],
            service_notes=operation["service_notes"],
        )
