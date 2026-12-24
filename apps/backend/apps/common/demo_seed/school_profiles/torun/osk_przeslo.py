from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_PRZESLO_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-przeslo",
    "name": "OSK Przęsło",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii AM, A, B, B+E i C."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 11",
    "postal_code": "87-100",
    "latitude": "53.020470",
    "longitude": "18.624920",
    "phone": "+48 500 100 410",
    "email": "biuro@osk-przeslo.example",
    "website": "https://osk-przeslo.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTX",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "AM",
            "Kurs AM Przęsło",
            2100,
            theory_hours=10,
            practice_hours=10,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs AM",
                    2100,
                    description="Motorower lub czterokołowiec lekki, 10 godzin praktyki.",
                    theory_hours=10,
                    practice_hours=10,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Przęsło",
            4000,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    4000,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Przęsło",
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
        offer(
            "B+E",
            "Kurs B+E Przęsło",
            2200,
            theory_hours=0,
            practice_hours=15,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B+E",
                    2200,
                    description="15 godzin praktyki z przyczepą, bez teorii.",
                    theory_hours=0,
                    practice_hours=15,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "C",
            "Kurs C Przęsło",
            4900,
            theory_hours=20,
            practice_hours=30,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs C",
                    4900,
                    description="20 godzin teorii i 30 godzin praktyki.",
                    theory_hours=20,
                    practice_hours=30,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("AM", "Romet", "Zetka", 2023, 1, transmission=VehicleTransmission.AUTOMATIC),
        fleet("A", "Yamaha", "MT-07", 2022, 1),
        fleet("B", "Volkswagen", "Polo", 2023, 2),
        fleet(
            "B",
            "Hyundai",
            "i10",
            2022,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B+E", "Toyota", "Hilux z przyczepą", 2021, 1),
        fleet("C", "MAN", "TGL", 2019, 1),
    ],
}
