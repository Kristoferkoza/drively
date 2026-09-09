"""The profile the demo has always run on, written down instead of hard-coded.

Nothing here is new: it is the branch layout, the record numbers, the staff
categories, the limited-role personas and the fleet notes that used to sit in
`schools.py`, `branches.py` and `vehicles.py`. Moving them into a profile is
what lets a second school run the same scenario, and keeping the values
identical is what keeps the existing demo and its tests unchanged.
"""

from __future__ import annotations

from datetime import date

from apps.schools.models import SchoolVehicleStatus
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS

from ..constants import (
    DOCS_CLERK_USER_EMAIL,
    IDLE_INSTRUCTOR_USER_EMAIL,
    PRICING_CLERK_USER_EMAIL,
)
from ..school_profiles.real_warsaw.autowera import AUTOWERA_SCHOOL

AUTOWERA_PRESENTATION: dict = {
    "key": "autowera",
    "school": AUTOWERA_SCHOOL,
    # Two extra Warsaw branches beyond the school's default one.
    "branches": (
        {
            "name": "Oddział Mokotów",
            "street": "ul. Puławska 120",
            "postal_code": "02-620",
            "city": "Warszawa",
        },
        {
            "name": "Oddział Praga",
            "street": "ul. Targowa 45",
            "postal_code": "03-728",
            "city": "Warszawa",
        },
    ),
    # The scenario runs one current course and one closed course of an earlier
    # category. A school selling a single category names it twice.
    "scenario_categories": {"primary": "B", "secondary": "A"},
    "staff": {
        "management_categories": ["A", "B", "B+E"],
        "instructor_categories": ["B"],
        "record_numbers": {
            "student": "EWI-DR-0001",
            "owner": "EWI-DR-0002",
            "manager": "EWI-DR-0003",
            "instructor": "EWI-DR-0101",
            "instructor_two_schools": "EWI-DR-0102",
        },
        # A documents-view-only clerk, an offer/pricing-only clerk and a freshly
        # added instructor with no lessons yet. Each demonstrates a narrowly
        # scoped membership; none carries a full management permission set.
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
                "instructor_record_number": "EWI-DR-0103",
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "data_scope": SchoolStaffDataScope.OWN,
            },
        ),
    },
    # Plate numbers are handed out in fleet order by the public seed, so a
    # profile addresses its own cars by that position.
    "vehicle_operations": (
        {
            "number": 1,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 380,
            "insurance_days": 340,
            "service_notes": "Główne auto manualne do jazd kat. B.",
        },
        {
            "number": 2,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 220,
            "insurance_days": 210,
            "service_notes": ("Auto z automatem używane do kursu B automat i egzaminów WORD."),
        },
        {
            "number": 3,
            "status": SchoolVehicleStatus.SERVICE,
            "inspection_days": 14,
            "insurance_days": 180,
            "service_notes": "Zestaw B+E w serwisie po przeglądzie hamulców przyczepy.",
        },
        {
            "number": 4,
            "status": SchoolVehicleStatus.ACTIVE,
            "inspection_days": 300,
            "insurance_days": 270,
            "service_notes": "Motocykl kat. A dostępny do jazd i egzaminów wewnętrznych.",
        },
        {
            "number": 5,
            "status": SchoolVehicleStatus.RETIRED,
            "inspection_days": -30,
            "insurance_days": -10,
            "service_notes": "Wycofany motocykl kat. A zostawiony do testów archiwum floty.",
        },
    ),
}
