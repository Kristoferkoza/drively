from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...vehicles import fleet

OSK_KOGA_SCHOOL: dict[str, Any] = {
    "key": "torun-osk-koga",
    "name": "OSK Koga",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Toruniu. Prowadzi kursy kategorii B."
    ),
    "city": "Toruń",
    "street": "ul. Przykładowa 5",
    "postal_code": "87-100",
    "latitude": "53.014850",
    "longitude": "18.615160",
    "phone": "+48 500 100 404",
    "email": "biuro@osk-koga.example",
    "website": "https://osk-koga.example/",
    "image_url": "",
    "opening_hours": "",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Torunia",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "CTM",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Koga",
            4000,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B manual",
                    4000,
                    description="30 godzin teorii i 30 godzin praktyki, skrzynia manualna.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4000,
                    description="30 godzin teorii i 30 godzin praktyki na aucie z automatem.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "PRACTICE_ONLY",
                    "Jazdy doszkalające po egzaminie",
                    3900,
                    description="Pakiet jazd praktycznych dla osób po egzaminie w WORD.",
                    theory_hours=0,
                    practice_hours=15,
                    sort_order=2,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [
        fleet("B", "Hyundai", "i20", 2023, 2),
        fleet(
            "B",
            "Toyota",
            "Yaris",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
