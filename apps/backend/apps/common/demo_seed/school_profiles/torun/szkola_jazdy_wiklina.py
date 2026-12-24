from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

SZKOLA_JAZDY_WIKLINA_SCHOOL: dict[str, Any] = {
    "key": "torun-szkola-jazdy-wiklina",
    "name": "Szkoła Jazdy Wiklina",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 8",
    "postal_code": "87-100",
    "latitude": "53.025800",
    "longitude": "18.664440",
    "phone": "+48 500 100 407",
    "email": "biuro@szkola-jazdy-wiklina.example",
    "website": "https://szkola-jazdy-wiklina.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTL",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Wiklina",
            4000,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4000,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4100,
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
        fleet("B", "Seat", "Ibiza", 2023, 2),
        fleet(
            "B",
            "Toyota",
            "Yaris",
            2022,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
