from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...school_services import BULWAR_SERVICES
from ...vehicles import fleet

OSK_BULWAR_SCHOOL: dict[str, Any] = {
    "key": "warszawa-osk-bulwar",
    "name": "OSK Bulwar",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 11",
    "postal_code": "03-176",
    "latitude": "52.324500",
    "longitude": "20.958300",
    "phone": "+48 500 100 310",
    "email": "biuro@osk-bulwar.example",
    "website": "https://osk-bulwar.example/",
    "image_url": "",
    "opening_hours": "Jazdy: pon.-ndz. 5:00-23:00",
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WPR",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B OSK Bulwar",
            4500,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B podstawowy",
                    4500,
                    description=(
                        "Kurs kategorii B po polsku z teorią online oraz e-learningiem, "
                        "30 godzinami praktyki i minimum dwiema jazdami tygodniowo."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4500,
                    description=(
                        "Ten sam kurs podstawowy kategorii B realizowany samochodem "
                        "z automatyczną skrzynią biegów."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "EXPRESS",
                    "Kurs B expressowy",
                    5500,
                    description=(
                        "Intensywny kurs kategorii B po polsku z teorią online, "
                        "e-learningiem, 30 godzinami praktyki i minimum czterema "
                        "jazdami tygodniowo."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
                course_variant(
                    "LANGUAGE",
                    "Driving course in English kat. B standard",
                    4800,
                    description=(
                        "Standardowy kurs kategorii B prowadzony po angielsku, z teorią "
                        "e-learningową, 30 godzinami jazd i egzaminami wewnętrznymi."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=3,
                ),
                course_variant(
                    "LANGUAGE",
                    "Driving course in English kat. B express",
                    5800,
                    description=(
                        "Ekspresowy kurs kategorii B prowadzony po angielsku, z teorią "
                        "e-learningową, 30 godzinami jazd i co najmniej czterema "
                        "jazdami w tygodniu."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=4,
                ),
            ],
        ),
    ],
    "services": BULWAR_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2025, 1),
        fleet("B", "Hyundai", "i20", 2025, 1),
        fleet(
            "B",
            "Toyota",
            "Yaris Cross",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
