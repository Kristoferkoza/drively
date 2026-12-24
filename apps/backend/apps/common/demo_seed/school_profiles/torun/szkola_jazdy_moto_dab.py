from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

SZKOLA_JAZDY_MOTO_DAB_SCHOOL: dict[str, Any] = {
    "key": "torun-szkola-jazdy-moto-dab",
    "name": "Szkoła Jazdy Moto Dąb",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii A1, A2, A i B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 9",
    "postal_code": "87-100",
    "latitude": "53.008430",
    "longitude": "18.605600",
    "phone": "+48 500 100 408",
    "email": "biuro@szkola-jazdy-moto-dab.example",
    "website": "https://szkola-jazdy-moto-dab.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTK",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "A1",
            "Kurs A1 Moto Dąb",
            3900,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1",
                    3900,
                    description="Motocykl do 125 cm3, 30 godzin teorii i 20 praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Moto Dąb",
            4200,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2",
                    4200,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Moto Dąb",
            4200,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    4200,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Moto Dąb",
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
        fleet("A1", "Honda", "CB125R", 2023, 1),
        fleet("A", "Yamaha", "MT-07", 2022, 1),
        fleet("B", "Ford", "Fiesta", 2023, 2),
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
