from __future__ import annotations

from typing import Any

from ...course_offers import course_variant, offer, scope, standard_scope

MOTO_BRZEG_SCHOOL: dict[str, Any] = {
    "key": "warszawa-moto-brzeg",
    "name": "Moto Brzeg Warszawa",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B i A."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 7",
    "postal_code": "02-601",
    "latitude": "52.204100",
    "longitude": "21.003900",
    "phone": "+48 500 100 306",
    "email": "biuro@moto-brzeg.example",
    "website": "https://moto-brzeg.example/",
    "image_url": "",
    "opening_hours": (
        "Biuro: ul. Przykładowa 1, pon.-pt. 9:00-19:00\n"
        "Punkty kontaktowe: ul. Przykładowa 2, "
        "ul. Przykładowa 3"
    ),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WMS",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Moto Brzeg",
            4990,
            supports_online_theory=True,
            verified=True,
            price_source="PHONE_CONFIRMED",
            next_course_start="2026-08-18",
            scope_items=[
                *standard_scope(),
                scope("WORD_ROUTES", True),
                scope("CAR_PICKUP", True, "W granicach Warszawy."),
            ],
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs stacjonarny kat. B",
                    4990,
                    description="Standardowy kurs kategorii B z teorią stacjonarną.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "STANDARD",
                    "Kurs stacjonarny kat. B dla uczniów i studentów",
                    4890,
                    description="Cena dla uczniów i studentów.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs kat. B automat",
                    4990,
                    description="Kurs kategorii B realizowany samochodem z automatem.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=4,
                ),
                course_variant(
                    "LANGUAGE",
                    "Course in English kat. B",
                    5290,
                    description="Kurs kategorii B prowadzony w języku angielskim.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=5,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Moto Brzeg",
            3500,
            practice_hours=20,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs kat. A",
                    3500,
                    description="Kurs prawa jazdy kategorii A.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
    ],
    "instructors": [],
    "fleet": [],
}
