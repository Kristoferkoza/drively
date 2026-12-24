from __future__ import annotations

from typing import Any

from ...course_offers import course_variant, offer
from ...school_services import ZIELONA_AUTO_SZKOLA_SERVICES
from ...vehicles import fleet

ZIELONA_AUTO_SZKOLA_SCHOOL: dict[str, Any] = {
    "key": "warszawa-zielona-auto-szkola",
    "name": "Zielona Auto Szkoła",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 6",
    "postal_code": "00-842",
    "latitude": "52.230300",
    "longitude": "21.003700",
    "phone": "+48 500 100 305",
    "email": "biuro@zielona-auto-szkola.example",
    "website": "https://zielona-auto-szkola.example/",
    "image_url": "",
    "opening_hours": "Biuro: godziny niepodane publicznie",
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WDA",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Zielona Auto Szkoła",
            3500,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B standardowy",
                    3500,
                    description=(
                        "Kurs po polsku z 30 godzinami praktyki; jazdy łączone "
                        "Hyundai i20 oraz Suzuki Swift 1.2."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4000,
                    description=(
                        "Kurs po polsku z 30 godzinami praktyki samochodem "
                        "z automatyczną skrzynią biegów."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs B Suzuki Swift 1.2",
                    3800,
                    description=(
                        "Kurs po polsku z 30 godzinami praktyki samochodem Suzuki Swift 1.2."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
            ],
        ),
    ],
    "services": ZIELONA_AUTO_SZKOLA_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Hyundai", "i20", 2025, 1),
        fleet("B", "Suzuki", "Swift 1.2", 2025, 1),
    ],
}
