"""Instructor scope on the staff list, card and workload: a member who only teaches reaches
one row, their own, not every colleague's contact data.
"""

import pytest

from apps.schools.models import Branch, SchoolStaffMembership
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from apps.schools.selectors.staff import apply_staff_scope
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

STAFF_URL = "/api/v1/schools/memberships/{uuid}/staff/"
STAFF_DETAIL_URL = "/api/v1/schools/memberships/{uuid}/staff/{staff}/"
WORKLOAD_URL = "/api/v1/schools/memberships/{uuid}/staff/workload/"


def _member(school, slug, permissions, **extra_fields):
    return create_membership(
        create_user(f"staff-{slug}@example.com", first_name="Imie", last_name=slug),
        school,
        permissions,
        categories=["B"],
        **extra_fields,
    )


def _client(membership):
    return authenticated_client(membership.user)


# The instructor preset has no canViewStaff, the gap is about a school that
# grants it by hand (e.g. so an instructor can see the team's schedule) and hands
# over the whole team's contact data along with it.
INSTRUCTOR_WITH_STAFF_VIEW = {**INSTRUCTOR_WORK_PERMISSIONS, "canViewStaff": True}


def _school_with_team():
    school = create_school("OSK Scope Kadry")
    instructor_a = _member(school, "a", INSTRUCTOR_WITH_STAFF_VIEW)
    instructor_b = _member(school, "b", INSTRUCTOR_WITH_STAFF_VIEW)
    # Without `canTeachLessons`, which `MANAGER_WORK_PERMISSIONS` includes, so this fixture is not
    # an instructor: workload rows follow that key.
    manager = _member(
        school,
        "manager",
        {**MANAGER_WORK_PERMISSIONS, "canTeachLessons": False},
    )
    return school, instructor_a, instructor_b, manager


def test_instructor_sees_only_themselves_on_the_staff_list():
    school, instructor_a, _, _ = _school_with_team()

    response = _client(instructor_a).get(STAFF_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(instructor_a.user.uuid)


def test_instructor_search_does_not_reveal_a_colleague():
    school, instructor_a, instructor_b, _ = _school_with_team()

    response = _client(instructor_a).get(
        STAFF_URL.format(uuid=school.uuid),
        {"search": instructor_b.user.last_name},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_instructor_cannot_open_a_colleagues_card():
    school, instructor_a, instructor_b, _ = _school_with_team()

    response = _client(instructor_a).get(
        STAFF_DETAIL_URL.format(uuid=school.uuid, staff=instructor_b.user.uuid),
    )

    assert response.status_code == 404


def test_instructor_still_opens_their_own_card():
    school, instructor_a, _, _ = _school_with_team()

    response = _client(instructor_a).get(
        STAFF_DETAIL_URL.format(uuid=school.uuid, staff=instructor_a.user.uuid),
    )

    assert response.status_code == 200


def test_manager_and_office_keep_the_whole_team():
    school, _, _, manager = _school_with_team()
    office = _member(school, "office", OFFICE_WORK_PERMISSIONS)

    for membership in (manager, office):
        response = _client(membership).get(STAFF_URL.format(uuid=school.uuid))
        assert response.status_code == 200
        assert response.data["totalCount"] == 4


def test_workload_shows_an_instructor_only_their_own_week():
    school, instructor_a, _, manager = _school_with_team()

    own = _client(instructor_a).get(WORKLOAD_URL.format(uuid=school.uuid))
    team = _client(manager).get(WORKLOAD_URL.format(uuid=school.uuid))

    assert own.status_code == 200
    assert len(own.data["items"]) == 1
    assert own.data["items"][0]["uuid"] == str(instructor_a.user.uuid)
    # The manager still sees both instructors (the manager's own permissions
    # explicitly omit `canTeachLessons`, so they are not a workload row
    # themselves).
    assert len(team.data["items"]) == 2


def test_the_scope_helper_passes_office_through_and_narrows_an_instructor():
    school, instructor_a, _, manager = _school_with_team()
    base = SchoolStaffMembership.objects.filter(school=school)

    assert list(apply_staff_scope(base, instructor_a)) == [instructor_a]
    assert apply_staff_scope(base, manager).count() == 3


def test_a_branch_scoped_instructor_sees_their_branch_not_the_whole_school():
    """A membership *is* in a branch through ``.branches``, and the
    roster narrows to it the same way it already does for OWN and SCHOOL."""
    school = create_school("OSK Scope Oddzialow")
    branch_a = Branch.objects.create(school=school, name="Mokotow")
    branch_b = Branch.objects.create(school=school, name="Praga")

    scoped = _member(
        school,
        "scoped",
        INSTRUCTOR_WITH_STAFF_VIEW,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    scoped.branches.set([branch_a])
    colleague_same_branch = _member(school, "same-branch", INSTRUCTOR_WITH_STAFF_VIEW)
    colleague_same_branch.branches.set([branch_a])
    colleague_other_branch = _member(school, "other-branch", INSTRUCTOR_WITH_STAFF_VIEW)
    colleague_other_branch.branches.set([branch_b])

    response = _client(scoped).get(STAFF_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    seen = {item["uuid"] for item in response.data["items"]}
    assert seen == {str(scoped.user.uuid), str(colleague_same_branch.user.uuid)}


def test_a_branch_scoped_instructor_with_no_branch_sees_only_themselves():
    """An empty ``.branches`` is "no reach", never "every branch"."""
    school = create_school("OSK Bez Oddzialu")
    branch = Branch.objects.create(school=school, name="Wola")
    unassigned = _member(
        school,
        "unassigned",
        INSTRUCTOR_WITH_STAFF_VIEW,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    colleague = _member(school, "colleague", INSTRUCTOR_WITH_STAFF_VIEW)
    colleague.branches.set([branch])

    response = _client(unassigned).get(STAFF_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(unassigned.user.uuid)


def test_a_hand_built_view_only_membership_sees_only_itself():
    """A hand-granted "Kadra: podgląd" reaches one row, its own:
    reach is a stored scope, and this membership was given none wider.
    """
    school, _, _, _ = _school_with_team()
    viewer = _member(school, "viewer", {"canViewStaff": True})

    response = _client(viewer).get(STAFF_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(viewer.user.uuid)
