"""A school that has just signed up: no students, lessons, money or reviews.

The empty-state specs need an owner whose panel is genuinely empty, and a second membership for an existing owner would change which school every other spec lands on; it carries no course offers, so the search, the city counts and the sitemap leave it out, which is what makes it fresh rather than an empty school the product still advertises.
"""

from datetime import date

from django.contrib.auth import get_user_model
from django.db.models import Q

from apps.schools.models import DrivingSchool, SchoolStaffMembership
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch

from .constants import FRESH_OWNER_USER_EMAIL
from .registry import register
from .staff_personas import create_demo_staff_persona

DEMO_FRESH_SCHOOL_NAME = "OSK Czysta Karta"
DEMO_FRESH_SCHOOL_SLUG = "warszawa-czysta-karta"

FRESH_OWNER = {
    "email": FRESH_OWNER_USER_EMAIL,
    "first_name": "Olga",
    "last_name": "Startowa",
    "birth_date": date(1989, 3, 2),
    "phone": "+48 501 670 680",
    "instructor_record_number": "",
    "categories": [],
    "permissions": MANAGER_WORK_PERMISSIONS,
    "data_scope": SchoolStaffDataScope.SCHOOL,
}


def reset_demo_fresh_school() -> None:
    """Remove the fresh school and its owner before every seed run.

    Memberships first, since they PROTECT both the school and the account, and the registry tolerates rows left pointing at nothing.
    """
    schools = DrivingSchool.objects.filter(slug=DEMO_FRESH_SCHOOL_SLUG)
    users = get_user_model().objects.filter(email=FRESH_OWNER_USER_EMAIL)
    SchoolStaffMembership.objects.filter(Q(school__in=schools) | Q(user__in=users)).delete()
    schools.delete()
    users.delete()


def create_demo_fresh_school(*, scenario_key) -> SchoolStaffMembership:
    """The fresh school and its owner; idempotent, both registered."""
    school, _ = DrivingSchool.objects.update_or_create(
        slug=DEMO_FRESH_SCHOOL_SLUG,
        defaults={
            "name": DEMO_FRESH_SCHOOL_NAME,
            "city": "Warszawa",
            "street": "ul. Startowa 1",
            "postal_code": "01-001",
            "description": (
                "Nowo założona szkoła, która nie przyjęła jeszcze pierwszego kursanta."
            ),
            "is_active": True,
        },
    )
    ensure_default_branch(school)
    # School before membership: the scenario teardown walks the registry in
    # reverse, so the membership goes first and the school's PROTECT link is
    # gone by the time the school is deleted.
    register(scenario_key, school)
    return create_demo_staff_persona(school=school, scenario_key=scenario_key, spec=FRESH_OWNER)
