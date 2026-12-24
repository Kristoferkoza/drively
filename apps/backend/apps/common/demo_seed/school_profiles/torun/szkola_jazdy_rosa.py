from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

SZKOLA_JAZDY_ROSA_SCHOOL: dict[str, Any] = {
    "key": "torun-szkola-jazdy-rosa",
    "name": "Szkoła Jazdy Rosa",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii A1, A2, A, B, C i C+E."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 10",
    "postal_code": "87-100",
    "latitude": "53.016450",
    "longitude": "18.617280",
    "phone": "+48 500 100 409",
    "email": "biuro@szkola-jazdy-rosa.example",
    "website": "https://szkola-jazdy-rosa.example/",
    "image_url": "",
    "opening_hours": "Biuro: pon. 10:00-18:00, wt.-pt. 9:00-17:00",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTR",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "A1",
            "Kurs A1 Rosa",
            4000,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1",
                    4000,
                    description="Motocykl do 125 cm3, 30 godzin teorii i 20 praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Rosa",
            4500,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2",
                    4500,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Rosa",
            4500,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    4500,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Rosa",
            4500,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4500,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4500,
                    description="30 godzin teorii i 30 godzin praktyki na aucie z automatem.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "C",
            "Kurs C Rosa",
            5200,
            theory_hours=20,
            practice_hours=30,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs C",
                    5200,
                    description="20 godzin teorii i 30 godzin praktyki.",
                    theory_hours=20,
                    practice_hours=30,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "C+E",
            "Kurs C+E Rosa",
            6700,
            theory_hours=0,
            practice_hours=25,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs C+E",
                    6700,
                    description="25 godzin praktyki z zestawem, bez zajęć teoretycznych.",
                    theory_hours=0,
                    practice_hours=25,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("A", "Yamaha", "MT-07", 2024, 1),
        fleet("A1", "Honda", "CB125R", 2024, 1),
        fleet("B", "Toyota", "Yaris", 2023, 2),
        fleet(
            "B",
            "Volkswagen",
            "Golf",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("C", "MAN", "TGL", 2020, 1),
        fleet("C+E", "MAN", "TGX z naczepą", 2020, 1),
    ],
}
