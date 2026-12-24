from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_PIERNIK_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-piernik",
    "name": "OSK Piernik",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii A1, A2, A, B i B+E."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 3",
    "postal_code": "87-100",
    "latitude": "53.020280",
    "longitude": "18.678040",
    "phone": "+48 500 100 402",
    "email": "biuro@osk-piernik.example",
    "website": "https://osk-piernik.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTP",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "A1",
            "Kurs A1 Piernik",
            3800,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1",
                    3800,
                    description="Motocykl do 125 cm3, 30 godzin teorii i 20 praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Piernik",
            3800,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2",
                    3800,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Piernik",
            3800,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    3800,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Piernik",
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
            "Kurs B+E Piernik",
            2100,
            theory_hours=0,
            practice_hours=15,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B+E",
                    2100,
                    description="15 godzin praktyki z przyczepą, bez teorii.",
                    theory_hours=0,
                    practice_hours=15,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("A", "Yamaha", "MT-03", 2023, 1),
        fleet("B", "Kia", "Rio", 2023, 2),
        fleet(
            "B",
            "Volkswagen",
            "Polo",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B+E", "Ford", "Ranger z przyczepą", 2021, 1),
    ],
}
