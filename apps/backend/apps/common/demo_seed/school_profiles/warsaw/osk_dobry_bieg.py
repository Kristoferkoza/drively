from __future__ import annotations

from typing import Any

from ...course_offers import course_variant, offer
from ...school_services import DOBRY_BIEG_SERVICES

OSK_DOBRY_BIEG_SCHOOL: dict[str, Any] = {
    "key": "warszawa-osk-dobry-bieg",
    "name": "OSK Dobry Bieg",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 10",
    "postal_code": "01-111",
    "latitude": "52.239900",
    "longitude": "20.932300",
    "phone": "+48 500 100 309",
    "email": "biuro@osk-dobry-bieg.example",
    "website": "https://osk-dobry-bieg.example/",
    "image_url": "",
    "opening_hours": (
        "Biuro: ul. Przykładowa 1\n"
        "Punkty konsultacyjne: Mokotów, Grochów, Gocław i Bielany"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WMP",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B OSK Dobry Bieg",
            4690,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B standardowy online manual",
                    4690,
                    description=(
                        "Kurs kategorii B na skrzyni manualnej z teorią online, "
                        "30 godzinami teorii i 30 godzinami praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs B standardowy stacjonarny manual",
                    4790,
                    description=(
                        "Kurs kategorii B na skrzyni manualnej z teorią stacjonarną, "
                        "30 godzinami teorii i 30 godzinami praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "EXTENDED",
                    "Kurs B rozszerzony online",
                    6190,
                    description=(
                        "Rozszerzony kurs kategorii B z teorią online i 40 godzinami "
                        "zajęć praktycznych."
                    ),
                    theory_hours=30,
                    practice_hours=40,
                    sort_order=2,
                ),
                course_variant(
                    "EXTENDED",
                    "Kurs B rozszerzony stacjonarny",
                    6290,
                    description=(
                        "Rozszerzony kurs kategorii B z teorią stacjonarną i 40 godzinami "
                        "zajęć praktycznych."
                    ),
                    theory_hours=30,
                    practice_hours=40,
                    sort_order=3,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Kurs B VIP online manual",
                    5790,
                    description=(
                        "Indywidualny kurs kategorii B w 4 tygodnie, na skrzyni manualnej "
                        "i z teorią online."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=4,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Kurs B VIP stacjonarny manual",
                    5890,
                    description=(
                        "Indywidualny kurs kategorii B w 4 tygodnie, na skrzyni manualnej "
                        "i z teorią stacjonarną."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=5,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B standardowy online automat",
                    4790,
                    description=(
                        "Standardowy kurs kategorii B na automacie z teorią online, "
                        "30 godzinami teorii i 30 godzinami praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=6,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B standardowy stacjonarny automat",
                    4890,
                    description=(
                        "Standardowy kurs kategorii B na automacie z teorią stacjonarną, "
                        "30 godzinami teorii i 30 godzinami praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=7,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B VIP online automat",
                    5700,
                    description=(
                        "Indywidualny kurs kategorii B w 4 tygodnie, na automacie "
                        "i z teorią online."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=8,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B VIP stacjonarny automat",
                    6000,
                    description=(
                        "Indywidualny kurs kategorii B w 4 tygodnie, na automacie "
                        "i z teorią stacjonarną."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=9,
                ),
                course_variant(
                    "EVENING",
                    'Kurs B "jazdy nocne"',
                    4990,
                    description=(
                        "Kurs kategorii B z teorią online lub stacjonarną oraz 10 godzinami "
                        "jazd nocnych w ramach 30 godzin praktyki."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=10,
                ),
            ],
        ),
    ],
    "services": DOBRY_BIEG_SERVICES,
    "instructors": [],
    "fleet": [],
}
