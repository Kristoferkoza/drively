"""OSK Latarnia, Warszawa: the profile for the first live demo.

Public data only and every person invented: the name, address, hours, categories and prices come from what the school publishes and the map pin is the street rounded, while the office and instructor accounts and every car but the one the school names are demo furniture.
"""

from __future__ import annotations

from datetime import date

from apps.schools.models import (
    SchoolServiceFulfillmentType,
    SchoolServiceType,
    SchoolStaffDataScope,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS

from ..constants import (
    DOCS_CLERK_USER_EMAIL,
    IDLE_INSTRUCTOR_USER_EMAIL,
    PRICING_CLERK_USER_EMAIL,
)
from ..course_offers import course_variant, offer
from ..school_services import school_service
from ..staff_personas import DOCS_CLERK_WORK_PERMISSIONS, PRICING_CLERK_WORK_PERMISSIONS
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
    # Invented names for the shared demo accounts, keyed like `DEMO_USER_SPECS`;
    # the e-mail addresses stay, they are how the demo signs in.
    "personas": {
        "new": ("Natalia", "Sikora"),
        "student": ("Jakub", "Wiśniewski"),
        "theory_heavy": ("Tomasz", "Wróbel"),
        "enrolled": ("Anna", "Mazur"),
        "paperwork": ("Karolina", "Zielińska"),
        "exam_ready": ("Michał", "Kaczmarek"),
        "failed_exam": ("Ewa", "Dąbrowska"),
        "passed": ("Piotr", "Lewandowski"),
        "owner": ("Marta", "Jabłońska"),
        "manager": ("Joanna", "Krawczyk"),
        "instructor": ("Adam", "Nowicki"),
        "instructor_two_schools": ("Łukasz", "Pietrzak"),
        "support": ("Olga", "Wieczorek"),
        "payments_staff": ("Paweł", "Adamczyk"),
        "candidate": ("Kamil", "Wojciechowski"),
        "reconsent": ("Renata", "Kubiak"),
    },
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
                "last_name": "Szymańska",
                "birth_date": date(1993, 2, 10),
                "phone": "+48 501 610 620",
                "categories": [],
                "instructor_record_number": "",
                "permissions": DOCS_CLERK_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.SCHOOL,
            },
            {
                "email": PRICING_CLERK_USER_EMAIL,
                "first_name": "Robert",
                "last_name": "Grabowski",
                "birth_date": date(1987, 9, 22),
                "phone": "+48 501 630 640",
                "categories": [],
                "instructor_record_number": "",
                "permissions": PRICING_CLERK_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.SCHOOL,
            },
            {
                "email": IDLE_INSTRUCTOR_USER_EMAIL,
                "first_name": "Grzegorz",
                "last_name": "Michalski",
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
