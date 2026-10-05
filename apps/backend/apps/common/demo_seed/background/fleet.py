from datetime import timedelta

from apps.licensing.models import LicenseCategory
from apps.schools.models import SchoolVehicle, SchoolVehicleStatus

from .constants import BACKGROUND_FLEET


def create_background_fleet(*, school, now, plate_prefix: str = "WAB") -> list[SchoolVehicle]:
    category_b = LicenseCategory.objects.get(code="B")
    vehicles: list[SchoolVehicle] = []
    for spec in BACKGROUND_FLEET:
        vehicle, _created = SchoolVehicle.objects.update_or_create(
            school=school,
            # The constant carries the default school's plates; a profile swaps in its prefix.
            registration_number=spec["registration_number"].replace("WAB", plate_prefix, 1),
            defaults={
                "brand": spec["brand"],
                "model": spec["model"],
                "year": spec["year"],
                "license_category": category_b,
                "transmission": spec["transmission"],
                "status": SchoolVehicleStatus.ACTIVE,
                "inspection_valid_until": (now + timedelta(days=300)).date(),
                "insurance_valid_until": (now + timedelta(days=270)).date(),
                "service_notes": "Auto szkoleniowe w codziennej rotacji.",
            },
        )
        vehicles.append(vehicle)
    return vehicles
