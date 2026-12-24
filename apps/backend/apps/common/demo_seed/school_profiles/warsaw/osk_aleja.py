from __future__ import annotations

from typing import Any

from ...course_offers import course_variant, offer
from ...school_services import OSK_ALEJA_SERVICES
from ...vehicles import fleet

OSK_ALEJA_SCHOOL: dict[str, Any] = {
    "key": "warszawa-osk-aleja",
    "name": "OSK ALEJA",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 12",
    "postal_code": "00-871",
    "latitude": "52.231241",
    "longitude": "20.986380",
    "phone": "+48 500 100 311",
    "email": "biuro@osk-aleja.example",
    "website": "https://osk-aleja.example/",
    "image_url": "",
    "opening_hours": (
        "Biuro: pon. i czw. 17:00-19:00\n" "Kontakt: inne terminy po uzgodnieniu telefonicznym"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WTE",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B OSK ALEJA",
            4200,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B stacjonarny",
                    4200,
                    description=(
                        "Kurs kategorii B z 30 godzinami teorii i 30 godzinami "
                        "praktyki; wykłady stacjonarne w dni powszednie."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "EXPRESS",
                    "Kurs indywidualny B ekspres",
                    6000,
                    description=(
                        "Indywidualny kurs ekspresowy kategorii B z gwarancją "
                        "jazd co 2 dzień i wykładami online."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
            ],
        ),
    ],
    "services": OSK_ALEJA_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2025, 2),
    ],
}
