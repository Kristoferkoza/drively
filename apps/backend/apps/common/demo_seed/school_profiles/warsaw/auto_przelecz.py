from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

AUTO_PRZELECZ_SCHOOL: dict[str, Any] = {
    "key": "warszawa-auto-przelecz",
    "name": "Auto-Przełęcz",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii AM, A1, A2, A, B, B1, B+E i C."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 4",
    "postal_code": "03-231",
    "latitude": "52.311000",
    "longitude": "21.012600",
    "phone": "+48 500 100 303",
    "email": "biuro@auto-przelecz.example",
    "website": "https://auto-przelecz.example/",
    "image_url": "",
    "opening_hours": ("Biuro: pon.-pt. 10:00-18:00\n" "Weekend: sob. 21:00-24:00, nd. 00:00-14:00"),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WAT",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "AM",
            "Kurs AM Auto-Przełęcz",
            1500,
            theory_hours=10,
            practice_hours=10,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs AM",
                    1500,
                    description="10 godzin teorii i 10 godzin praktyki na skuterze 50.",
                    theory_hours=10,
                    practice_hours=10,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A1",
            "Kurs A1 Auto-Przełęcz",
            3600,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1",
                    3600,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Auto-Przełęcz",
            3600,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2",
                    3600,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z A1 na A2",
                    2200,
                    description="Wariant obejmujący 10 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Auto-Przełęcz",
            3600,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    3600,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z A2 na A",
                    2200,
                    description="Wariant obejmujący 10 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Auto-Przełęcz",
            4800,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4800,
                    description="30 godzin teorii i 30 godzin praktyki na Suzuki Swift.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4800,
                    description="30 godzin teorii i 30 godzin praktyki na Toyota Yaris.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "B1",
            "Kurs B1 Auto-Przełęcz",
            4000,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B1",
                    4000,
                    description="30 godzin teorii i 30 godzin praktyki na Tata Nano.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B+E",
            "Kurs B+E Auto-Przełęcz",
            3000,
            theory_hours=0,
            practice_hours=15,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B+E",
                    3000,
                    description="15 godzin praktyki bez zajęć teoretycznych.",
                    theory_hours=0,
                    practice_hours=15,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "C",
            "Kurs C Auto-Przełęcz",
            4880,
            theory_hours=20,
            practice_hours=30,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs C",
                    4880,
                    description=(
                        "20 godzin teorii i 30 godzin praktyki na DAF z 8-biegową skrzynią."
                    ),
                    theory_hours=20,
                    practice_hours=30,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("AM", "Skuter", "50", 2025, 1, transmission=VehicleTransmission.AUTOMATIC),
        fleet("A", "Yamaha", "MT-07", 2025, 1),
        fleet("A2", "Suzuki", "Gladius 650", 2025, 1),
        fleet("A1", "Honda", "125", 2025, 1),
        fleet("B", "Suzuki", "Swift", 2025, 1),
        fleet(
            "B",
            "Toyota",
            "Yaris",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B1", "Tata", "Nano", 2025, 1),
        fleet("B+E", "Volkswagen", "Caravelle z przyczepą", 2025, 1),
        fleet("C", "DAF", "8 biegów", 2025, 1),
    ],
}
