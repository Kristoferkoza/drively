from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_SPICHLERZ_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-spichlerz",
    "name": "OSK Spichlerz",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii AM, A, B, B+E, C, C+E i D."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 6",
    "postal_code": "87-100",
    "latitude": "53.018330",
    "longitude": "18.610930",
    "phone": "+48 500 100 405",
    "email": "biuro@osk-spichlerz.example",
    "website": "https://osk-spichlerz.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTS",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "AM",
            "Kurs AM Spichlerz",
            2050,
            theory_hours=10,
            practice_hours=10,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs AM",
                    2050,
                    description="Motorower lub czterokołowiec lekki, 10 godzin praktyki.",
                    theory_hours=10,
                    practice_hours=10,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Spichlerz",
            4050,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A",
                    4050,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "B",
            "Kurs B Spichlerz",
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
                    4400,
                    description="Kurs kategorii B na aucie z automatyczną skrzynią biegów.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "B+E",
            "Kurs B+E Spichlerz",
            2300,
            theory_hours=0,
            practice_hours=15,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B+E",
                    2300,
                    description="15 godzin praktyki z przyczepą, bez teorii.",
                    theory_hours=0,
                    practice_hours=15,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "C",
            "Kurs C Spichlerz",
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
        offer(
            "C+E",
            "Kurs C+E Spichlerz",
            6400,
            theory_hours=0,
            practice_hours=25,
            variants=[
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs C+E",
                    6400,
                    description="25 godzin praktyki z zestawem, bez zajęć teoretycznych.",
                    theory_hours=0,
                    practice_hours=25,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "D",
            "Kurs D Spichlerz",
            5600,
            theory_hours=20,
            practice_hours=40,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs D po C",
                    5600,
                    description="Kurs autobusowy dla osób z kategorią C.",
                    theory_hours=20,
                    practice_hours=40,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("AM", "Romet", "Zetka", 2024, 1, transmission=VehicleTransmission.AUTOMATIC),
        fleet("A", "Kawasaki", "Z650", 2023, 1),
        fleet("B", "Škoda", "Fabia", 2023, 2),
        fleet(
            "B",
            "Toyota",
            "Corolla",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B+E", "Volkswagen", "Transporter z przyczepą", 2021, 1),
        fleet("C", "MAN", "TGM", 2019, 1),
        fleet("C+E", "Scania", "R450 z naczepą", 2019, 1),
        fleet("D", "Solaris", "Urbino 12", 2018, 1),
    ],
}
