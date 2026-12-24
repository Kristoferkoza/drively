from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

CENTRUM_WIATRAK_SCHOOL: dict[str, Any] = {
    "key": "torun-centrum-wiatrak",
    "name": "Centrum Szkoleniowe Wiatrak",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 1",
    "postal_code": "87-100",
    "latitude": "53.025440",
    "longitude": "18.584010",
    "phone": "+48 500 100 400",
    "email": "biuro@centrum-wiatrak.example",
    "website": "https://centrum-wiatrak.example/",
    "image_url": "",
    "opening_hours": "pon.-pt. 8:00-17:00, sob. 9:00-12:00",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTE",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Wiatrak",
            4100,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4100,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4200,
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
        fleet("B", "Škoda", "Fabia", 2023, 2),
        fleet(
            "B",
            "Volkswagen",
            "Golf",
            2022,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
