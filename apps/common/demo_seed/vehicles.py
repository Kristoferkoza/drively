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


def create_demo_vehicle_operations(*, school, now) -> None:
    update_vehicle_state(
        school=school,
        registration_number="WAB 0001",
        status=SchoolVehicleStatus.ACTIVE,
        now=now,
        inspection_days=380,
        insurance_days=340,
        service_notes="Główne auto manualne do jazd kat. B w seedzie operacyjnym.",
    )
    update_vehicle_state(
        school=school,
        registration_number="WAB 0002",
        status=SchoolVehicleStatus.ACTIVE,
        now=now,
        inspection_days=220,
        insurance_days=210,
        service_notes="Auto z automatem używane do kursu B automat i egzaminów WORD.",
    )
    update_vehicle_state(
        school=school,
        registration_number="WAB 0003",
        status=SchoolVehicleStatus.SERVICE,
        now=now,
        inspection_days=14,
        insurance_days=180,
        service_notes="Zestaw B+E w serwisie po przeglądzie hamulców przyczepy.",
    )
    update_vehicle_state(
        school=school,
        registration_number="WAB 0004",
        status=SchoolVehicleStatus.ACTIVE,
        now=now,
        inspection_days=300,
        insurance_days=270,
        service_notes="Motocykl kat. A dostępny do jazd i egzaminów wewnętrznych.",
    )
    update_vehicle_state(
        school=school,
        registration_number="WAB 0005",
        status=SchoolVehicleStatus.RETIRED,
        now=now,
        inspection_days=-30,
        insurance_days=-10,
        service_notes="Wycofany motocykl kat. A zostawiony do testów archiwum floty.",
    )
