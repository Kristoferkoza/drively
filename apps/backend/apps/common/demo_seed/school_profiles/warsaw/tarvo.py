from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...school_services import TARVO_SERVICES
from ...vehicles import fleet

TARVO_SCHOOL: dict[str, Any] = {
    "key": "warszawa-tarvo",
    "name": "TARVO",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B, A, A2, A1 i AM."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 2",
    "postal_code": "01-466",
    "latitude": "52.241620",
    "longitude": "20.921580",
    "phone": "+48 500 100 301",
    "email": "biuro@tarvo.example",
    "website": "https://tarvo.example/",
    "image_url": "",
    "opening_hours": "Biuro: pon.-pt. 13:00-18:00",
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WSB",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B TARVO",
            5200,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    5200,
                    description=(
                        "Kurs kategorii B z 30 godzinami wykładów, 30 godzinami jazd "
                        "praktycznych i egzaminem wewnętrznym jako 31. godziną jazdy."
                    ),
                    theory_hours=30,
                    practice_hours=31,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    5200,
                    description=(
                        "Kurs kategorii B realizowany samochodem z automatyczną " "skrzynią biegów."
                    ),
                    theory_hours=30,
                    practice_hours=31,
                    sort_order=1,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A TARVO",
            4200,
            practice_hours=21,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A Yamaha MT-07",
                    4200,
                    description="Kurs kategorii A z 30 godzinami wykładów i 21 godzinami jazd.",
                    theory_hours=30,
                    practice_hours=21,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs A po A2",
                    2100,
                    description="Wariant praktyczny dla osób przechodzących z kategorii A2.",
                    theory_hours=0,
                    practice_hours=11,
                    sort_order=2,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs A po A1",
                    4200,
                    description="Wariant praktyczny dla osób przechodzących z kategorii A1.",
                    theory_hours=0,
                    practice_hours=21,
                    sort_order=3,
                ),
            ],
        ),
        offer(
            "A2",
            "Kurs A2 TARVO",
            4200,
            practice_hours=21,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A2 Yamaha MT-07",
                    4200,
                    description=("Kurs kategorii A2 z 30 godzinami wykładów i 21 godzinami jazd."),
                    theory_hours=30,
                    practice_hours=21,
                    is_default=True,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Kurs A2 po A1",
                    2100,
                    description="Wariant praktyczny dla osób przechodzących z kategorii A1.",
                    theory_hours=0,
                    practice_hours=11,
                    sort_order=2,
                ),
            ],
        ),
        offer(
            "A1",
            "Kurs A1 TARVO",
            4000,
            practice_hours=21,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A1 Honda 125",
                    4000,
                    description=("Kurs kategorii A1 z 30 godzinami wykładów i 21 godzinami jazd."),
                    theory_hours=30,
                    practice_hours=21,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "AM",
            "Kurs AM TARVO",
            2100,
            practice_hours=11,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs AM skuter lub motorower",
                    2100,
                    description=("Kurs kategorii AM z 30 godzinami wykładów i 11 godzinami jazd."),
                    theory_hours=30,
                    practice_hours=11,
                    is_default=True,
                ),
            ],
        ),
    ],
    "services": TARVO_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2024, 1),
        fleet("B", "Hyundai", "i20", 2024, 1),
        fleet(
            "B",
            "Toyota",
            "Aygo X",
            2024,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet(
            "B",
            "Skoda",
            "Fabia",
            2024,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("A", "Yamaha", "MT-07 ABS", 2024, 1),
        fleet("A2", "Yamaha", "MT-07 ABS", 2024, 1),
        fleet("A1", "Honda", "CBF 125", 2023, 1),
        fleet("A1", "KTM", "Duke 125", 2023, 1),
        fleet("AM", "Romet", "ZK-50", 2023, 1),
        fleet("AM", "Kymco", "Agility 50", 2023, 1),
    ],
}
