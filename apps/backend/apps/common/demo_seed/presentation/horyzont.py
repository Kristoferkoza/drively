"""OSK Horyzont: an invented school, and the proof that a profile is swappable.

Nothing here refers to a real business. It exists so a test can seed two
different identities through the same scenario and see both stand up: this one
deliberately differs in shape from Latarnia, with two categories, two branches
and a fleet of its own, so "the scenario reads the profile" is checked against
something other than a copy of the default.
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

HORYZONT_SERVICES = [
    school_service(
        "Jazda doszkalająca B",
        "Godzina jazd dodatkowych po kursie.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        categories=["B"],
        course_addon_price=160,
        standalone_price=180,
        unit_label="godz.",
        max_quantity=50,
        available_as_course_addon=True,
        available_standalone=True,
        sort_order=10,
    ),
]

HORYZONT_SCHOOL: dict = {
    "key": "gdynia-horyzont",
    "name": "OSK Horyzont",
    "description": (
        "Fikcyjny ośrodek szkolenia kierowców używany do sprawdzenia, że profil "
        "pokazowy da się podmienić bez zmian w scenariuszu."
    ),
    "city": "Gdynia",
    "street": "ul. Portowa 12",
    "postal_code": "81-350",
    "latitude": "54.5189",
    "longitude": "18.5305",
    "phone": "+48 500 100 200",
    "email": "biuro@horyzont.example",
    "website": "https://horyzont.example/",
    "image_url": "",
    "opening_hours": "Biuro: pon.-pt. 9:00-17:00",
    "pass_rate": 0,
    "registry_authority": "Prezydent Miasta Gdyni",
    "is_registry_verified": False,
    "data_source_url": "",
    "data_verified_at": "",
    "is_active": True,
    "plate_prefix": "GHZ",
    "seed_reviews": False,
    "seed_practical_exam_attempts": False,
    "seed_inactive_variants": False,
    "offers": [
        offer(
            "B",
            "Kurs B Horyzont",
            4200,
            practice_hours=30,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs B programowy",
                    4200,
                    description="30 godzin teorii i 30 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=30,
                    is_default=True,
                ),
            ],
        ),
        offer(
            "A",
            "Kurs A Horyzont",
            3600,
            practice_hours=20,
            supports_online_theory=True,
            variants=[
                course_variant(
                    "STANDARD",
                    "Kurs A programowy",
                    3600,
                    description="30 godzin teorii i 20 godzin praktyki.",
                    theory_hours=30,
                    practice_hours=20,
                    is_default=True,
                ),
            ],
        ),
    ],
    "services": HORYZONT_SERVICES,
    "instructors": [],
    "fleet": [
        fleet("B", "Skoda", "Fabia", 2024, 1),
        fleet(
            "B",
            "Skoda",
            "Fabia DSG",
            2023,
            1,
            transmission=VehicleTransmission.AUTOMATIC,
        ),
        fleet("A", "Honda", "CB500F", 2023, 1),
    ],
}

HORYZONT_PRESENTATION: dict = {
    "key": "horyzont",
    "school": HORYZONT_SCHOOL,
    "branches": (
        {
            "name": "Oddział Chylonia",
            "street": "ul. Morska 200",
            "postal_code": "81-006",
            "city": "Gdynia",
        },
    ),
    "scenario_categories": {"primary": "B", "secondary": "A"},
    "staff": {
        "management_categories": ["A", "B"],
        "instructor_categories": ["B"],
        "record_numbers": {
            "student": "EWI-HZ-0001",
            "owner": "EWI-HZ-0002",
            "manager": "EWI-HZ-0003",
            "instructor": "EWI-HZ-0101",
            "instructor_two_schools": "EWI-HZ-0102",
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
                "instructor_record_number": "EWI-HZ-0103",
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.OWN,
            },
        ),
    },
    "vehicle_operations": (
        {
            "number": 1,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 300,
            "insurance_days": 280,
            "service_notes": "Auto manualne do jazd kat. B.",
        },
        {
            "number": 3,
            "status": SchoolVehicleStatus.SERVICE,
            "inspection_days": 20,
            "insurance_days": 150,
            "service_notes": "Motocykl kat. A w serwisie przed sezonem.",
        },
    ),
}
