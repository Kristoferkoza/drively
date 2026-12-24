from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_JESION_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-jesion",
    "name": "OSK Jesion",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 7",
    "postal_code": "87-100",
    "latitude": "53.027250",
    "longitude": "18.680240",
    "phone": "+48 500 100 406",
    "email": "biuro@osk-jesion.example",
    "website": "https://osk-jesion.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTG",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Jesion",
            4200,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4200,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4300,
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
            "Hyundai",
            "i20",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
