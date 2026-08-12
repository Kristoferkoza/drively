"""UST-02, a school can finally see and change its own branches.

The ``Branch`` model and its scope arrived with IDENT-02, but nothing let a
school manage them: the structure was written by a migration and then frozen.
These tests pin the door that opens it, and the two things it must refuse.
"""

import pytest
from rest_framework.test import APIClient

from apps.schools.models import Branch, SchoolStaffMembership
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    ensure_default_branch(school)
    manager = create_user("branch-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=permissions,
    )
    client = APIClient()
    client.force_authenticate(user=manager)
    return client, school


def _url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/branches/"


def test_a_school_lists_and_creates_its_branches():
    client, school = _setup()

    listed = client.get(_url(school))
    assert listed.status_code == 200
    assert [branch["isDefault"] for branch in listed.data] == [True]

    created = client.post(
        _url(school),
        {"name": "Mokotów", "street": "Puławska 1", "city": "Warszawa"},
        format="json",
    )

    assert created.status_code == 201
    # A new branch is never the default: the school already has exactly one.
    assert created.data["isDefault"] is False
    assert created.data["isActive"] is True
    assert Branch.objects.filter(school=school).count() == 2


def test_the_default_branch_cannot_be_switched_off():
    """It is the branch every school is guaranteed to have and the fallback
    that resource creation assigns to."""
    client, school = _setup()
    default = Branch.objects.get(school=school, is_default=True)

    response = client.delete(f"{_url(school)}{default.uuid}/")

    assert response.status_code == 400
    default.refresh_from_db()
    assert default.is_active is True


def test_deactivating_a_branch_keeps_it_rather_than_deleting_it():
    """Lessons, vehicles and enrolments point at branches with PROTECT, so a
    real delete would either fail or take history with it."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")

    response = client.delete(f"{_url(school)}{branch.uuid}/")

    assert response.status_code == 200
    branch.refresh_from_db()
    assert branch.is_active is False
    assert Branch.objects.filter(pk=branch.pk).exists()


def test_branch_management_requires_settings_management():
    viewer = {**EMPTY_WORK_PERMISSIONS, "canViewSchoolSettings": True}
    client, school = _setup(permissions=viewer)

    assert client.get(_url(school)).status_code == 200  # reading is settings:view
    assert client.post(_url(school), {"name": "Nowy"}, format="json").status_code == 403


def test_another_schools_branch_is_not_reachable():
    client, _ = _setup()
    other = create_school("OSK Obca")
    foreign = ensure_default_branch(other)

    response = client.patch(
        f"/api/v1/schools/memberships/{other.uuid}/branches/{foreign.uuid}/",
        {"name": "Przejęty"},
        format="json",
    )

    assert response.status_code in (403, 404)
    foreign.refresh_from_db()
    assert foreign.name != "Przejęty"


def test_assigning_a_membership_to_branches_narrows_its_scope():
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    colleague = SchoolStaffMembership.objects.create(
        user=create_user("branch-colleague@example.com"),
        school=school,
    )

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{colleague.user.uuid}/branches/",
        {"allBranches": False, "branchUuids": [str(branch.uuid)]},
        format="json",
    )

    assert response.status_code == 200
    colleague.refresh_from_db()
    assert colleague.all_branches is False
    assert list(colleague.branches.values_list("uuid", flat=True)) == [branch.uuid]


def test_you_cannot_widen_your_own_branch_scope():
    """The manage-staff-permissions capability scopes colleagues, never its
    holder. A branch-limited manager must not be able to lift their own limit
    with a self-directed PATCH (self-edit guard, matching the permission editor
    in staff.py). Regression for the branch-scope self-escalation."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    manager = SchoolStaffMembership.objects.get(school=school)
    manager.all_branches = False
    manager.save(update_fields=["all_branches"])
    manager.branches.set([branch])

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{manager.user.uuid}/branches/",
        {"allBranches": True},
        format="json",
    )

    assert response.status_code == 403
    manager.refresh_from_db()
    assert manager.all_branches is False
    assert list(manager.branches.values_list("uuid", flat=True)) == [branch.uuid]


def test_the_school_wide_marker_clears_a_stale_assignment():
    """An empty branch set means *no* branch, so a leftover list must not be
    able to reappear if the marker is ever flipped back."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    colleague = SchoolStaffMembership.objects.create(
        user=create_user("branch-wide@example.com"),
        school=school,
        all_branches=False,
    )
    colleague.branches.set([branch])

    client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{colleague.user.uuid}/branches/",
        {"allBranches": True},
        format="json",
    )

    colleague.refresh_from_db()
    assert colleague.all_branches is True
    assert list(colleague.branches.all()) == []


def test_staff_detail_reports_the_branch_access_the_editor_renders():
    """The assignment UI (UST-02 slice 2) reads the current state from the staff
    detail payload, so it has to carry it, and hide the list a school-wide
    marker overrides, matching the write path."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    pinned = SchoolStaffMembership.objects.create(
        user=create_user("branch-pinned@example.com"),
        school=school,
        all_branches=False,
    )
    pinned.branches.set([branch])
    wide = SchoolStaffMembership.objects.create(
        user=create_user("branch-everywhere@example.com"),
        school=school,
        all_branches=True,
    )
    wide.branches.set([branch])  # stale list the marker must hide

    pinned_payload = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{pinned.user.uuid}/",
    )
    wide_payload = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{wide.user.uuid}/",
    )

    assert pinned_payload.status_code == 200
    assert pinned_payload.data["allBranches"] is False
    assert pinned_payload.data["branchUuids"] == [str(branch.uuid)]
    assert wide_payload.data["allBranches"] is True
    assert wide_payload.data["branchUuids"] == []
