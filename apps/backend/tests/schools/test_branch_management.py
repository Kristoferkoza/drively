"""UST-02, a school can finally see and change its own branches.

The ``Branch`` model and its scope arrived with IDENT-02, but nothing let a
school manage them: the structure was written by a migration and then frozen.
These tests pin the door that opens it, and the two things it must refuse.
"""

import pytest

from apps.schools.models import Branch, SchoolStaffMembership
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _setup(permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    ensure_default_branch(school)
    manager = create_user("branch-manager@example.com")
    create_membership(manager, school, permissions)
    client = authenticated_client(manager)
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


def _access_url(school, member):
    return f"/api/v1/schools/memberships/{school.uuid}" f"/staff/{member.user.uuid}/permissions/"


def test_assigning_a_membership_to_branches_narrows_its_scope():
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    colleague = create_membership(
        create_user("branch-colleague@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
    )

    response = client.patch(
        _access_url(school, colleague),
        {
            "dataScope": SchoolStaffDataScope.BRANCHES,
            "branchUuids": [str(branch.uuid)],
        },
        format="json",
    )

    assert response.status_code == 200
    colleague.refresh_from_db()
    assert colleague.data_scope == SchoolStaffDataScope.BRANCHES
    assert list(colleague.branches.values_list("uuid", flat=True)) == [branch.uuid]


def test_editing_only_the_branch_list_is_saved():
    """Reach is one decision made of two fields, and a request may carry only
    the second. Gating the branch write on "did the scope change" dropped every
    edit that added or removed a branch without touching the scope, and
    answered 200 while doing it."""
    client, school = _setup()
    first = Branch.objects.create(school=school, name="Praga")
    second = Branch.objects.create(school=school, name="Mokotow")
    colleague = create_membership(
        create_user("branch-relist@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    colleague.branches.set([first])

    response = client.patch(
        _access_url(school, colleague),
        {
            "dataScope": SchoolStaffDataScope.BRANCHES,
            "branchUuids": [str(first.uuid), str(second.uuid)],
        },
        format="json",
    )

    assert response.status_code == 200
    colleague.refresh_from_db()
    assert sorted(colleague.branches.values_list("uuid", flat=True)) == sorted(
        [first.uuid, second.uuid]
    )


def test_you_cannot_widen_your_own_branch_scope():
    """The manage-staff-permissions capability scopes colleagues, never its
    holder. A branch-limited manager must not be able to lift their own limit
    with a self-directed PATCH. Regression for the branch-scope
    self-escalation."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    manager = SchoolStaffMembership.objects.get(school=school)
    manager.data_scope = SchoolStaffDataScope.BRANCHES
    manager.save(update_fields=["data_scope"])
    manager.branches.set([branch])

    response = client.patch(
        _access_url(school, manager),
        {"dataScope": SchoolStaffDataScope.SCHOOL},
        format="json",
    )

    assert response.status_code == 403
    manager.refresh_from_db()
    assert manager.data_scope == SchoolStaffDataScope.BRANCHES
    assert list(manager.branches.values_list("uuid", flat=True)) == [branch.uuid]


def test_widening_the_scope_clears_a_stale_assignment():
    """A branch list means something only while the scope is "these branches",
    so widening past it drops the list rather than leaving it to reappear."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    colleague = create_membership(
        create_user("branch-wide@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    colleague.branches.set([branch])

    client.patch(
        _access_url(school, colleague),
        {"dataScope": SchoolStaffDataScope.SCHOOL},
        format="json",
    )

    colleague.refresh_from_db()
    assert colleague.data_scope == SchoolStaffDataScope.SCHOOL
    assert list(colleague.branches.all()) == []


def test_staff_detail_reports_the_branch_assignment():
    """The access card reads the current state from the staff detail payload,
    so it has to carry it. There is no second marker to reconcile against any
    more: what is stored is what the member is posted to."""
    client, school = _setup()
    branch = Branch.objects.create(school=school, name="Praga")
    pinned = create_membership(
        create_user("branch-pinned@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    pinned.branches.set([branch])
    wide = create_membership(
        create_user("branch-everywhere@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    pinned_payload = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{pinned.user.uuid}/",
    )
    wide_payload = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{wide.user.uuid}/",
    )

    assert pinned_payload.status_code == 200
    assert pinned_payload.data["dataScope"] == SchoolStaffDataScope.BRANCHES
    assert pinned_payload.data["branchUuids"] == [str(branch.uuid)]
    assert wide_payload.data["dataScope"] == SchoolStaffDataScope.SCHOOL
    assert wide_payload.data["branchUuids"] == []
