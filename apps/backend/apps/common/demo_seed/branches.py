"""Demo branches (oddziały) for the multi-branch demo school.

L26-DATA-07 slice 2. The seed never created branches, so every seeded school had
none and every branch-scoped resource carried ``branch=NULL``. This module gives
the managed demo school a default branch plus two extra ones (the 2-3 target of
`data-07-architektura-seeda.md`), keeps the secondary school single-branch for
contrast, and spreads staff and resources across them.

Branch selection always goes through the IDENT-02 services
(``ensure_default_branch``, ``resolve_membership_home_branch``); the scope logic
itself (``selectors/branch_scope.py``) is untouched.

Branches are deliberately **not** registered in the demo scenario: they are
structural, like the school's address, so ``--reset-demo-school-data`` removes
the synthetic workflow but leaves the branch layout intact. The school-level
teardown deletes branches last (after lessons, vehicles and enrollments), so the
``PROTECT`` links added here never block a reset.
"""

from __future__ import annotations

from apps.schools.models import Branch, CourseEnrollment, DrivingLesson, SchoolVehicle
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.services.branches import (
    ensure_default_branch,
    resolve_membership_home_branch,
)

from .background.constants import BACKGROUND_INSTRUCTOR_EMAIL_PREFIX

# Two extra Warsaw branches beyond the school's default one.
DEMO_EXTRA_BRANCHES = (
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
)


def create_demo_branches(*, school) -> list[Branch]:
    """The school's default branch followed by the extra demo branches.

    Idempotent: the default one comes from ``ensure_default_branch`` and the
    extras are keyed by ``(school, name)``.
    """
    branches = [ensure_default_branch(school)]
    for spec in DEMO_EXTRA_BRANCHES:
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

    Background instructors are scoped round-robin: a third keep the scope they
    were seeded with and the rest are posted to one of the extra branches. Curated staff (owner, manager, office, curated
    instructors) always stay school-wide, so the panel keeps a full-visibility
    persona.

    Vehicles are distributed round-robin. Enrollments and lessons follow their
    assigned instructor's home branch via ``resolve_membership_home_branch``, so
    a branch-scoped instructor's students and lessons live in that instructor's
    branch and nothing contradicts the scope rules. Whatever has no instructor
    falls back to the default branch.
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
