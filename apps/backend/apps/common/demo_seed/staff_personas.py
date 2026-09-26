"""One staff persona: the account if it is missing, the membership, the registry row.

Shared by the limited-role staff of the demo school and the owner of the fresh school, so the membership defaults live in one place.
"""

from django.contrib.auth import get_user_model

from apps.schools.models import SchoolStaffMembership, SchoolStaffMembershipStatus
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS

from .registry import register
from .users import create_demo_user

# The only seed staff whose permissions are not a preset from
# apps.schools.permissions: each shows one narrow office role on purpose.
DOCS_CLERK_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    "canViewStudents": True,
    "canViewDocuments": True,
    "canViewLessonDocumentation": True,
}
PRICING_CLERK_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    "canViewPricing": True,
    "canManagePricing": True,
}


def create_demo_staff_persona(*, school, scenario_key, spec) -> SchoolStaffMembership:
    """Idempotent: an existing account is reused, the membership is upserted.

    ``spec`` carries the account fields and the membership ones in one mapping.
    """
    user = get_user_model().objects.filter(email=spec["email"]).first()
    if user is None:
        user = create_demo_user(
            email=spec["email"],
            first_name=spec["first_name"],
            last_name=spec["last_name"],
            birth_date=spec["birth_date"],
            phone=spec["phone"],
        )
    membership, _ = SchoolStaffMembership.objects.update_or_create(
        user=user,
        school=school,
        defaults={
            "instructor_record_number": spec["instructor_record_number"],
            "categories": spec["categories"],
            "permissions": spec["permissions"],
            "data_scope": spec["data_scope"],
            "preferred_lesson_duration_minutes": 90,
            "next_lesson_at": None,
            "status": SchoolStaffMembershipStatus.ACTIVE,
        },
    )
    register(scenario_key, membership)
    return membership
