from __future__ import annotations

from typing import Any

from apps.schools.models import VehicleTransmission

from ...course_offers import course_variant, offer
from ...school_services import VISTULA_SERVICES
from ...vehicles import fleet

VISTULA_DRIVING_SCHOOL_SCHOOL: dict[str, Any] = {
    "key": "warszawa-vistula-driving-school",
    "name": "Vistula Driving School",
    "description": (
        "Zmyślona szkoła jazdy z danych pokazowych w Warszawie. Prowadzi kursy kategorii B."
    ),
    "city": "Warszawa",
    "street": "ul. Przykładowa 15",
    "postal_code": "02-972",
    "latitude": "52.165000",
    "longitude": "21.080300",
    "phone": "+48 500 100 314",
    "email": "biuro@vistula-driving-school.example",
    "website": "https://vistula-driving-school.example/",
    "image_url": "",
    "opening_hours": ("Kontakt: telefon, WhatsApp i email\n" "Druga lokalizacja: ul. Przykładowa 2"),
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "WDS",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Vistula Driving School",
            5500,
            variants=[
                course_variant(
                    "LANGUAGE",
                    "Driving course in English kat. B manual",
                    5500,
                    description=(
                        "Pełny kurs kategorii B prowadzony po angielsku na skrzyni "
                        "manualnej. Publiczny cennik wskazuje Suzuki Swift i Hyundai i20 "
                        "jako auta szkoleniowe z manualną skrzynią."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Driving course in English kat. B automatic",
                    5500,
                    description=(
                        "Pełny kurs kategorii B prowadzony po angielsku na skrzyni "
                        "automatycznej. Publiczny cennik wskazuje Toyotę Yaris Hybrid i "
                        "Hyundaia i20 Automatic jako auta szkoleniowe z automatem."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
                course_variant(
                    "EXPRESS",
                    "Driving course in English kat. B manual express",
                    6300,
                    description=(
                        "Ekspresowy kurs kategorii B prowadzony po angielsku, z częścią "
                        "praktyczną zaplanowaną w 25 dni."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=2,
                ),
                course_variant(
                    "EXPRESS",
                    "Driving course in English kat. B automatic express",
                    6300,
                    description=(
                        "Ekspresowy kurs kategorii B na automacie prowadzony po angielsku, "
                        "z częścią praktyczną zaplanowaną w 25 dni."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=3,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Convenient Driving Course kat. B",
                    7600,
                    description="Pakiet kursu z odbiorem i odwiezieniem kursanta. Cena od 7600 zł.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=4,
                ),
                course_variant(
                    "INDIVIDUAL",
                    "Express Convenient Driving Course kat. B",
                    8500,
                    description=(
                        "Ekspresowy pakiet kursu z odbiorem i odwiezieniem kursanta. "
                        "Cena od 8500 zł."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=5,
                ),
            ],
        ),
    ],
    "services": VISTULA_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Suzuki", "Swift", 2025, 1),
        fleet("B", "Hyundai", "i20", 2025, 1),
        fleet(
            "B",
            "Toyota",
            "Yaris Hybrid",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet(
            "B",
            "Hyundai",
            "i20 Automatic",
            2025,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}
