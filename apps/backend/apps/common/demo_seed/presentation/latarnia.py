"""OSK Latarnia, Warszawa: the profile for the first live demo.

**Public data only, and every person invented.** Name, address, opening hours,
the category the school teaches and its prices come from what the school itself
publishes (`data_source_url` below, read on 2026-09-09); the map pin is the
street, rounded, not a surveyed point. Everything a school does not publish is
demo furniture and is marked as such: the office and instructor accounts are
made-up people, and so is every car but the automatic one the school names on
its own page. A real employee must never be typed into a seed.
"""

from __future__ import annotations

from datetime import date

from apps.schools.models import (
    SchoolServiceFulfillmentType,
    SchoolServiceType,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS

from ..constants import (
    DOCS_CLERK_USER_EMAIL,
    IDLE_INSTRUCTOR_USER_EMAIL,
    PRICING_CLERK_USER_EMAIL,
)
from ..course_offers import course_variant, offer
from ..school_services import school_service
from ..vehicles import fleet

LATARNIA_SERVICES = [
    school_service(
        "Jazda doszkalająca B",
        "Godzina jazd dodatkowych dla kursantów i osób z prawem jazdy.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        categories=["B"],
        course_addon_price=150,
        standalone_price=150,
        unit_label="godz.",
        max_quantity=50,
        available_as_course_addon=True,
        available_standalone=True,
        sort_order=10,
    ),
]

LATARNIA_SCHOOL: dict = {
    "key": "warszawa-latarnia",
    "name": "OSK Latarnia",
    "description": (
        "Ośrodek szkolenia kierowców Latarnia przy ul. Konwiktorskiej w Warszawie. "
        "Publicznie dostępna oferta obejmuje kurs kategorii B w trybie weekendowym, "
        "wariant na skrzyni automatycznej oraz jazdy doszkalające."
    ),
    "city": "Warszawa",
    "street": "ul. Konwiktorska 7 lok. 5",
    "postal_code": "00-216",
    # The street, rounded to four decimals. A demo map pin, not a survey.
    "latitude": "52.2560",
    "longitude": "20.9970",
    "phone": "+48 504 610 674",
    "email": "osk@latarnia.example",
    "website": "https://www.latarnia.example/",
    "image_url": "",
    "opening_hours": "Biuro: pon.-śr. 16:00-18:00\nPozostałe dni po telefonicznym ustaleniu",
    "pass_rate": 0,
    "registry_authority": "Prezydent m.st. Warszawy",
    "is_registry_verified": False,
    "data_source_url": "https://www.latarnia.example/",
    "data_verified_at": "2026-09-09",
    "is_active": True,
    "plate_prefix": "WAK",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Latarnia",
            4499,
            practice_hours=30,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B weekendowy",
                    4499,
                    description=(
                        "30 godzin teorii i 30 godzin praktyki, badania lekarskie "
                        "i podręcznik w cenie."
                    ),
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
                course_variant(
                    "AUTOMATIC",
                    "Kurs B automat",
                    4499,
                    description="Kurs realizowany samochodem z automatyczną skrzynią biegów.",
                    theory_hours=30,
                    practice_hours=30,
                    sort_order=1,
                ),
            ],
        ),
    ],
    "services": LATARNIA_SERVICES,
    "instructors": [],
    # Only the automatic car is the school's own; the manual one is demo
    # furniture, because the school does not publish its fleet.
    "fleet": [
        fleet("B", "Toyota", "Yaris", 2024, 1),
        fleet(
            "B",
            "Fiat",
            "500",
            2024,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
    ],
}

LATARNIA_PRESENTATION: dict = {
    "key": "latarnia",
    "school": LATARNIA_SCHOOL,
    "branches": (),
    # One category, so the closed historical course is a second course of the
    # same one: a learner who finished earlier, which is what a single-category
    # school actually has.
    "scenario_categories": {"primary": "B", "secondary": "B"},
    "staff": {
        "management_categories": ["B"],
        "instructor_categories": ["B"],
        "record_numbers": {
            "student": "EWI-AK-0001",
            "owner": "EWI-AK-0002",
            "manager": "EWI-AK-0003",
            "instructor": "EWI-AK-0101",
            "instructor_two_schools": "EWI-AK-0102",
        },
        "limited_roles": (
            {
                "email": DOCS_CLERK_USER_EMAIL,
                "first_name": "Nina",
                "last_name": "Dokumenty",
                "birth_date": date(1993, 2, 10),
                "phone": "+48 501 610 620",
                "categories": [],
                "instructor_record_number": "",
                "permissions": {
                    **EMPTY_WORK_PERMISSIONS,
                    "canViewStudents": True,
                    "canViewDocuments": True,
                    "canViewLessonDocumentation": True,
                },
                "data_scope": SchoolStaffDataScope.SCHOOL,
            },
            {
                "email": PRICING_CLERK_USER_EMAIL,
                "first_name": "Robert",
                "last_name": "Cennik",
                "birth_date": date(1987, 9, 22),
                "phone": "+48 501 630 640",
                "categories": [],
                "instructor_record_number": "",
                "permissions": {
                    **EMPTY_WORK_PERMISSIONS,
                    "canViewPricing": True,
                    "canManagePricing": True,
                },
                "data_scope": SchoolStaffDataScope.SCHOOL,
            },
            {
                "email": IDLE_INSTRUCTOR_USER_EMAIL,
                "first_name": "Grzegorz",
                "last_name": "Nowy",
                "birth_date": date(1991, 6, 5),
                "phone": "+48 501 650 660",
                "categories": ["B"],
                "instructor_record_number": "EWI-AK-0103",
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.OWN,
            },
        ),
    },
    "vehicle_operations": (
        {
            "number": 1,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 380,
            "insurance_days": 340,
            "service_notes": "Auto manualne do jazd kat. B.",
        },
        {
            "number": 2,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 220,
            "insurance_days": 210,
            "service_notes": "Auto z automatem do kursu B automat i egzaminów WORD.",
        },
    ),
}
