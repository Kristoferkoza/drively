from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

SZKOLA_JAZDY_JASKOLKA_SCHOOL: dict[str, Any] = {
    "key": "torun-szkola-jazdy-jaskolka",
    "name": "Szkoła Jazdy Jaskółka",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii A i B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 12",
    "postal_code": "87-100",
    "latitude": "53.007500",
    "longitude": "18.607520",
    "phone": "+48 500 100 411",
    "email": "biuro@szkola-jazdy-jaskolka.example",
    "website": "https://szkola-jazdy-jaskolka.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTJ",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "A",
            "Kurs A Jaskółka",
            3900,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    3900,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Jaskółka",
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
        fleet("A", "Honda", "CB500F", 2022, 1),
        fleet("B", "Opel", "Corsa", 2023, 2),
        fleet(
            "B",
            "Toyota",
            "Aygo",
            2022,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
