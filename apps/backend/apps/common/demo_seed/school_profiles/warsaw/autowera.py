from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...school_services import AUTOWERA_SERVICES
from ...vehicles import fleet

AUTOWERA_SCHOOL: dict[str, Any] = {
    "key": "warszawa-autowera",
    "name": "AUTOWERA",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii A1, A2, A i B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 1",
    "postal_code": "01-211",
    "latitude": "52.223682",
    "longitude": "20.963729",
    "phone": "+48 500 100 300",
    "email": "biuro@autowera.example",
    "website": "https://autowera.example/",
    "image_url": "",
    "opening_hours": (
        "Infolinia: pon.-pt. 8:00-18:00\n"
        "Biuro: pon. 12:00-18:00, śr. 14:00-18:00, czw. 10:00-15:00"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WAB",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "A1",
            "Kurs A1 Autowera",
            3300,
            practice_hours=20,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1 programowy",
                    3300,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Autowera",
            3400,
            practice_hours=20,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2 programowy",
                    3400,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs A2 z A1",
                    2200,
                    description="Wariant dla osób przechodzących z kategorii A1.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=2,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Autowera",
            3400,
            practice_hours=20,
            supports_online_theory=True,
            # a stated group size, so the demo shows an offer that
            # counts seats down next to offers that state nothing at all.
            seat_capacity=8,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A programowy",
                    3400,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs A z A2",
                    2200,
                    description="Wariant dla osób przechodzących z kategorii A2.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=2,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Autowera",
            4800,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B programowy",
                    4800,
                    description="30 godzin teorii i 30 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "EXTENDED",
                    "Kurs B rozszerzony",
                    6200,
                    description="Wariant z 40 godzinami praktyki.",
                    theory_hours=30,
                    practice_hours=40,
                    sort_order=2,
                ),
                course_variant(
                    "EXPRESS",
                    "Kurs B ekspresowy",
                    5300,
                    description="Intensywny wariant kursu kategorii B.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=3,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Kurs B indywidualny",
                    5500,
                    description="Wariant z indywidualnym planem realizacji kursu.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=4,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    5000,
                    description="Kurs realizowany samochodem z automatyczną skrzynią biegów.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=5,
                ),
            ],
        ),
    ],
    "services": AUTOWERA_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2025, 1),
        fleet(
            "B",
            "Suzuki",
            "Swift Hybrid CVT",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B+E", "Volkswagen", "Transporter z przyczepą", 2023, 1),
        fleet("A", "Yamaha", "MT-07A ABS", 2024, 1),
        fleet("A", "Suzuki", "SFV650 Gladius ABS", 2023, 1),
        fleet("A1", "Yamaha", "RE29 MT125A", 2024, 1),
        fleet("A1", "Honda", "GLR1251WH", 2023, 1),
    ],
}
