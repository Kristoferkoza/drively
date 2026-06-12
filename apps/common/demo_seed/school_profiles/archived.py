from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ..course_offers import offer
from ..instructors import instructor
from ..vehicles import fleet

ARCHIVED_SCHOOLS: list[dict[str, Any]] = [
{
        "key": "archiwalny-osk-warszawa",
        "name": "Archiwalny OSK Warszawa",
        "description": "Nieaktywny ośrodek do testowania ukrywania wyników w API.",
        "city": "Warszawa",
        "street": "ul. Zamknięta 1",
        "postal_code": "00-999",
        "latitude": "52.247000",
        "longitude": "21.005000",
        "phone": "+48 22 999 99 99",
        "email": "archiwum@osk-warszawa.test",
        "website": "",
        "image_url": "",
        "opening_hours": "Zamknięte",
        "rating": "3.00",
        "review_count": 2,
        "pass_rate": 20,
        "registry_authority": "Prezydent m.st. Warszawy",
        "is_registry_verified": False,
        "is_active": False,
        "plate_prefix": "WA",
        "offers": [
            offer("B", "Archiwalny kurs B", 2999),
        ],
        "instructors": [
            instructor("Nieaktywny Instruktor", "3.00", 1, ["B"]),
        ],
        "fleet": [
            fleet("B", "Old", "Car", 2001, 1),
        ],
    },
]
