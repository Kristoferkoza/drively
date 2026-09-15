"""The instructors an office may assign are the ones its branch reach covers, in the picker and in the write alike."""

from datetime import date
from uuid import uuid4

import pytest

from apps.schools.models import Branch
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

ASSIGN_URL = "/api/v1/schools/memberships/{school}/students/{enrollment}/instructor/"
PROPOSAL_URL = "/api/v1/schools/memberships/{school}/students/{enrollment}/instructor-proposals/"


def _staff(school, slug, permissions, branches, **fields):
    membership = create_membership(
        create_user(f"assign-scope-{slug}-{school.pk}@example.com"), school, permissions, **fields
    )
    membership.branches.set(branches)
    return membership


def _school_with_instructors(name):
    """A learner in the default branch, and an instructor in it, in the other branch and in none."""

    school = create_school(name)
    home = ensure_default_branch(school)
    other = Branch.objects.create(school=school, name="Podgórze")
    instructors = {
        slug: _staff(school, slug, INSTRUCTOR_WORK_PERMISSIONS, branches, categories=["B"])
        for slug, branches in (("near", [home]), ("far", [other]), ("floating", []))
    }
    enrollment = create_enrollment(
        user=create_user(f"assign-scope-learner-{school.pk}@example.com"),
        school=school,
        branch=home,
        started_at=date(2026, 9, 1),
    )
    return school, home, enrollment, instructors


def test_a_branch_office_is_offered_and_may_assign_only_instructors_within_its_reach():
    school, home, enrollment, instructors = _school_with_instructors("OSK Przypisanie w Oddziale")
    office = _staff(
        school, "office", MANAGER_WORK_PERMISSIONS, [home], data_scope=SchoolStaffDataScope.BRANCHES
    )
    client = authenticated_client(office.user)
    urls = {"school": school.uuid, "enrollment": enrollment.uuid}
    far = instructors["far"]

    options = client.get(ASSIGN_URL.format(**urls))
    assert options.status_code == 200
    assert {option["uuid"] for option in options.data["options"]} == {
        str(instructors["near"].user.uuid),
        str(instructors["floating"].user.uuid),
    }
    assert far.user.email not in str(options.data)

    assigned = client.patch(
        ASSIGN_URL.format(**urls), {"instructorUuid": str(far.user.uuid)}, format="json"
    )
    assert assigned.status_code == 400
    assert "instructor_out_of_reach" in str(assigned.data["codes"])

    proposed = client.post(
        PROPOSAL_URL.format(**urls), {"instructorUuid": str(far.user.uuid)}, format="json"
    )
    assert proposed.status_code == 400
    assert "instructor_out_of_reach" in str(proposed.data["codes"])

    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor is None
    assert not enrollment.instructor_assignment_proposals.exists()

    unknown = client.patch(
        ASSIGN_URL.format(**urls), {"instructorUuid": str(uuid4())}, format="json"
    )
    assert unknown.data["codes"] == assigned.data["codes"]

    enrollment.assigned_instructor = far
    enrollment.save(update_fields=["assigned_instructor"])
    note_only = client.patch(
        ASSIGN_URL.format(**urls),
        {"instructorUuid": str(far.user.uuid), "note": "Kursant prosi o jazdy po 16."},
        format="json",
    )
    assert note_only.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == far


def test_assigning_across_branches_stays_with_the_whole_school_reach():
    school, _, enrollment, instructors = _school_with_instructors("OSK Przypisanie w Szkole")
    owner = _staff(
        school, "owner", MANAGER_WORK_PERMISSIONS, [], data_scope=SchoolStaffDataScope.SCHOOL
    )
    client = authenticated_client(owner.user)
    urls = {"school": school.uuid, "enrollment": enrollment.uuid}
    far = instructors["far"]

    options = client.get(ASSIGN_URL.format(**urls))
    assert options.status_code == 200
    assert str(far.user.uuid) in {option["uuid"] for option in options.data["options"]}

    assigned = client.patch(
        ASSIGN_URL.format(**urls), {"instructorUuid": str(far.user.uuid)}, format="json"
    )
    assert assigned.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == far
