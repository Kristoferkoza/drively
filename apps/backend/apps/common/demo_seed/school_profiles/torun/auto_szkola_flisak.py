from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

AUTO_SZKOLA_FLISAK_SCHOOL: dict[str, Any] = {
    "key": "torun-auto-szkola-flisak",
    "name": "Auto Szkoła Flisak",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii AM, A, B, B+E, C, C+E i D."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 2",
    "postal_code": "87-100",
    "latitude": "53.016090",
    "longitude": "18.610430",
    "phone": "+48 500 100 401",
    "email": "biuro@auto-szkola-flisak.example",
    "website": "https://auto-szkola-flisak.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTT",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "AM",
            "Kurs AM Flisak",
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
            "Kurs A Flisak",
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
            "Kurs B Flisak",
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
        offer(
            "B+E",
            "Kurs B+E Flisak",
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
            "Kurs C Flisak",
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
            "Kurs C+E Flisak",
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
            "Kurs D Flisak",
            5800,
            theory_hours=20,
            practice_hours=40,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs D po C",
                    5800,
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
        fleet("AM", "Zipp", "Simpli", 2023, 1, transmission=VehicleTransmission.AUTOMATIC),
        fleet("A", "Suzuki", "SV650", 2022, 1),
        fleet("B", "Renault", "Clio", 2023, 2),
        fleet(
            "B",
            "Škoda",
            "Scala",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("B+E", "Volkswagen", "Amarok z przyczepą", 2021, 1),
        fleet("C", "Iveco", "Eurocargo", 2019, 1),
        fleet("C+E", "MAN", "TGS z naczepą", 2019, 1),
        fleet("D", "Mercedes-Benz", "Conecto", 2018, 1),
    ],
}
