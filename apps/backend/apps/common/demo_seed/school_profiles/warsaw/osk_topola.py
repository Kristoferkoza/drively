from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_TOPOLA_SCHOOL: dict[str, Any] = {
    "key": "warszawa-osk-topola",
    "name": "OSK Topola",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 9",
    "postal_code": "02-174",
    "latitude": "52.181200",
    "longitude": "20.967400",
    "phone": "+48 500 100 308",
    "email": "biuro@osk-topola.example",
    "website": "https://osk-topola.example/",
    "image_url": "",
    "opening_hours": (
        "Biuro główne: ul. Przykładowa 1\n"
        "Punkt przy WORD: ul. Przykładowa 2\n"
        "Jazdy: 7 dni w tygodniu 6:00-22:00"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WLA",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B OSK Topola",
            4800,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B podstawowy manual",
                    4800,
                    description=(
                        "Podstawowy kurs kategorii B z 30 godzinami teorii, "
                        "30 godzinami praktyki i jedną godziną jazdy gratis jako "
                        "symulacją egzaminu państwowego."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "EXPRESS",
                    "Kurs B ekspresowy manual",
                    5800,
                    description=(
                        "Intensywny kurs kategorii B z możliwością zakończenia jazd "
                        "w 14 dni lub szybciej."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Kurs B indywidualny manual",
                    5400,
                    description=(
                        "Kurs kategorii B z indywidualnym podejściem i harmonogramem "
                        "dopasowanym do kursanta."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
                course_variant(
                    "EXTENDED",
                    "Kurs B rozszerzony manual",
                    6200,
                    description=(
                        "Rozszerzony kurs kategorii B z 40 godzinami jazd, czyli "
                        "10 dodatkowymi godzinami praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=40,
                    sort_order=3,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B po zdanej teorii w WORD",
                    4700,
                    description=(
                        "Wariant dla osób z zaliczonym egzaminem teoretycznym w WORD; "
                        "obejmuje praktykę i pierwszą pomoc bez pełnego bloku teorii."
                    ),
                    theory_hours=0,
                    practice_hours=30,
                    sort_order=4,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs B po B1",
                    3500,
                    description=(
                        "Wariant dla osób, które mają kategorię B1. Obejmuje 20 godzin "
                        "jazd bez części teoretycznej."
                    ),
                    theory_hours=0,
                    practice_hours=20,
                    sort_order=5,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B podstawowy automat",
                    4800,
                    description="Podstawowy kurs kategorii B na skrzyni automatycznej.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=6,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("B", "Hyundai", "i20", 2025, 1),
        fleet(
            "B",
            "Toyota",
            "AYGO X",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
