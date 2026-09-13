"""Demo branches (oddziały) for the multi-branch demo school.

Selection goes through the branch services and the scope logic itself is untouched, and the branches are not registered in the scenario: they are structural like the school's address, so a data reset leaves the layout intact and the school-level teardown deletes them last.
"""

from __future__ import annotations

from apps.schools.models import Branch, CourseEnrollment, DrivingLesson, SchoolVehicle
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.services.branches import (
    ensure_default_branch,
    resolve_membership_home_branch,
)

from .background.constants import BACKGROUND_INSTRUCTOR_EMAIL_PREFIX


def create_demo_branches(*, school, specs) -> list[Branch]:
    """The school's default branch followed by the extra branches its profile names.

    Idempotent, the extras being keyed by ``(school, name)``, and a school with one address passes none and keeps the common single-branch layout.
    """
    branches = [ensure_default_branch(school)]
    for spec in specs:
        branch, _ = Branch.objects.update_or_create(
            school=school,
            name=spec["name"],
            defaults={
                "street": spec["street"],
                "postal_code": spec["postal_code"],
                "city": spec["city"],
                "is_default": False,
                "is_active": True,
            },
        )
        branches.append(branch)
    return branches


def assign_demo_branch_scope(*, school, branches: list[Branch]) -> None:
    """Spread background staff and branch-scoped resources across ``branches``.

    Background instructors and vehicles go round-robin while curated staff stay school-wide so the panel keeps a full-visibility persona, and enrollments and lessons follow their instructor's home branch, falling back to the default when there is none.
    """
    default_branch = branches[0]

    background_instructors = list(
        school.staff_memberships.filter(
            user__email__startswith=BACKGROUND_INSTRUCTOR_EMAIL_PREFIX,
        ).order_by("user__email")
    )
    for index, membership in enumerate(background_instructors):
        target = index % len(branches)
        if target == 0:
            continue
        membership.data_scope = SchoolStaffDataScope.BRANCHES
        membership.save(update_fields=["data_scope"])
        membership.branches.set([branches[target]])

    vehicles = list(SchoolVehicle.objects.filter(school=school).order_by("id"))
    for index, vehicle in enumerate(vehicles):
        vehicle.branch = branches[index % len(branches)]
    if vehicles:
        SchoolVehicle.objects.bulk_update(vehicles, ["branch"])

    # Re-read the memberships so the branch scope set above is visible to the
    # resolver, then move each instructor's enrollments and lessons in bulk.
    for membership in school.staff_memberships.all():
        home = resolve_membership_home_branch(membership)
        CourseEnrollment.objects.filter(school=school, assigned_instructor=membership).update(
            branch=home
        )
        DrivingLesson.objects.filter(school=school, instructor=membership).update(branch=home)

    CourseEnrollment.objects.filter(school=school, branch__isnull=True).update(
        branch=default_branch
    )
    DrivingLesson.objects.filter(school=school, branch__isnull=True).update(branch=default_branch)
    SchoolVehicle.objects.filter(school=school, branch__isnull=True).update(branch=default_branch)


def create_demo_single_branch_school(*, school) -> Branch:
    """Give a secondary demo school just its default branch (contrast case)."""
    branch = ensure_default_branch(school)
    CourseEnrollment.objects.filter(school=school, branch__isnull=True).update(branch=branch)
    DrivingLesson.objects.filter(school=school, branch__isnull=True).update(branch=branch)
    SchoolVehicle.objects.filter(school=school, branch__isnull=True).update(branch=branch)
    return branch
