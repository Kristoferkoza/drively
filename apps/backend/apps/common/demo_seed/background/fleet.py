from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolVehicle, SchoolVehicleStatus

from .constants import BACKGROUND_FLEET


def create_background_fleet(*, school, now) -> list[SchoolVehicle]:
    category_b = LicenseCategory.objects.get(code="B")
    vehicles: list[SchoolVehicle] = []
    for spec in BACKGROUND_FLEET:
        vehicle, _created = SchoolVehicle.objects.update_or_create(
            school=school,
            registration_number=spec["registration_number"],
            defaults={
                "brand": spec["brand"],
                "model": spec["model"],
                "year": spec["year"],
                "license_category": category_b,
                "transmission": spec["transmission"],
                "status": SchoolVehicleStatus.ACTIVE,
                "inspection_valid_until": (now + timedelta(days=300)).date(),
                "insurance_valid_until": (now + timedelta(days=270)).date(),
                "service_notes": "Auto floty tła dla wolumenu jazd w seedzie demo.",
            },
        )
        vehicles.append(vehicle)
    return vehicles
