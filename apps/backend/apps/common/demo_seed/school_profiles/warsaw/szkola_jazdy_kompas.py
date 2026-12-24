from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

SZKOLA_JAZDY_KOMPAS_SCHOOL: dict[str, Any] = {
    "key": "warszawa-szkola-jazdy-kompas",
    "name": "Szkoła Jazdy Kompas",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B, A i A2."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 13",
    "postal_code": "01-908",
    "latitude": "52.290800",
    "longitude": "20.933300",
    "phone": "+48 500 100 312",
    "email": "biuro@szkola-jazdy-kompas.example",
    "website": "https://szkola-jazdy-kompas.example/",
    "image_url": "",
    "opening_hours": (
        "Biuro: ul. Przykładowa 1\n"
        "Punkty kontaktowe: Metro Bródno/Bazyliańska 20, "
        "Metro Trocka/Zamiejska, Metro Księcia Janusza/Górczewska, "
        "Metro Młociny, Powstańców Śląskich 127A, Bora-Komorowskiego 14A, "
        "al. Rzeczypospolitej"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WMJ",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Szkoła Jazdy Kompas",
            4900,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B z teorią stacjonarną",
                    4900,
                    description=("Wariant z wykładami wieczorowymi, porannymi lub weekendowymi."),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs B z teorią online",
                    4800,
                    description="Wykłady online na żywo z wykładowcą.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs B z teorią e-learning",
                    4700,
                    description="Samodzielna nauka w domu na platformie edukacyjnej.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4900,
                    description="Kurs kategorii B z dowolnym rodzajem teorii i automatem.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=3,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z B1 na B",
                    2900,
                    description="Wariant obejmujący 20 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=20,
                    sort_order=4,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Szkoła Jazdy Kompas",
            3700,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A z teorią stacjonarną",
                    3700,
                    description=("Wariant z wykładami wieczorowymi, porannymi lub weekendowymi."),
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs A z teorią e-learning",
                    3700,
                    description="Samodzielna nauka w domu na platformie edukacyjnej.",
                    theory_hours=30,
                    practice_hours=20,
                    sort_order=1,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs A z teorią online",
                    3700,
                    description="Teoria online w domu na żywo z wykładowcą.",
                    theory_hours=30,
                    practice_hours=20,
                    sort_order=2,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z A2 na A",
                    1900,
                    description="Wariant obejmujący 10 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=3,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z A1 na A",
                    3700,
                    description="Wariant obejmujący 20 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=20,
                    sort_order=4,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 Szkoła Jazdy Kompas",
            3700,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2 z teorią stacjonarną",
                    3700,
                    description=("Wariant z wykładami wieczorowymi, porannymi lub weekendowymi."),
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs A2 z teorią e-learning",
                    3700,
                    description="Samodzielna nauka w domu na platformie edukacyjnej.",
                    theory_hours=30,
                    practice_hours=20,
                    sort_order=1,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs A2 z teorią online",
                    3700,
                    description="Teoria online w domu na żywo z wykładowcą.",
                    theory_hours=30,
                    practice_hours=20,
                    sort_order=2,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Przejście z A1 na A2",
                    1900,
                    description="Wariant obejmujący 10 godzin jazd bez teorii.",
                    theory_hours=0,
                    practice_hours=10,
                    sort_order=3,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2025, 1),
        fleet(
            "B",
            "Toyota",
            "Yaris",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet(
            "B",
            "Opel",
            "Mokka",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("A", "Yamaha", "MT-07", 2025, 1),
    ],
}
