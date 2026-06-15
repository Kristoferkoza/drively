from typing import Any

from apps.schools.models import VehicleTransmission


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
