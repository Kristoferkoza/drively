from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_BASZTA_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-baszta",
    "name": "OSK Baszta",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 4",
    "postal_code": "87-100",
    "latitude": "53.019430",
    "longitude": "18.609350",
    "phone": "+48 500 100 403",
    "email": "biuro@osk-baszta.example",
    "website": "https://osk-baszta.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTW",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Baszta",
            3300,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    3300,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    3500,
                    description="30 godzin teorii i 30 godzin praktyki na aucie z automatem.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("B", "Toyota", "Yaris", 2022, 2),
        fleet(
            "B",
            "Kia",
            "Picanto",
            2022,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
