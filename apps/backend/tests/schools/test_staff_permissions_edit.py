"""UST-01 — an admin can edit an existing membership's permissions.

Until now ``canManageStaffPermissions`` guarded nothing: permissions were
written once at approval and no endpoint could change them, so the key hid a
feature that did not exist. These tests pin the endpoint that gives it a job,
the audit trail it leaves, and the two things it must refuse.
"""

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    normalize_work_permissions,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("permissions-admin@example.com")
    colleague = create_user("permissions-colleague@example.com")
    admin_membership = SchoolStaffMembership.objects.create(
        user=admin,
        school=school,
        permissions=admin_permissions,
    )
    target = SchoolStaffMembership.objects.create(
        user=colleague,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=admin)
    return client, school, admin_membership, target


def _url(school, membership):
    return f"/api/v1/schools/memberships/{school.uuid}/staff/{membership.user.uuid}/permissions/"


def test_an_admin_edits_a_colleagues_permissions():
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.permissions == OFFICE_WORK_PERMISSIONS
    assert response.data["permissions"]["canManageStudents"] is True


def test_taking_a_permission_away_actually_takes_it_away():
    """The map is replaced, not merged.

    A merge would make "take this away" indistinguishable from "leave it
    alone", and revoking is the half that matters.
    """
    client, school, _, target = _setup()

    client.patch(
        _url(school, target),
        {"permissions": {**INSTRUCTOR_WORK_PERMISSIONS, "canTeachLessons": False}},
        format="json",
    )

    target.refresh_from_db()
    assert target.permissions["canTeachLessons"] is False
    assert target.permissions["canViewLessons"] is True


def test_the_change_is_recorded_in_the_membership_audit():
    client, school, admin_membership, target = _setup()

    client.patch(
        _url(school, target),
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    entry = SchoolStaffMembershipAudit.objects.get(
        membership=target,
        action=SchoolStaffMembershipAuditAction.PERMISSIONS_CHANGED,
    )
    assert entry.actor == admin_membership.user
    assert entry.from_permissions["canTeachLessons"] is True
    assert entry.to_permissions["canTeachLessons"] is False
    assert entry.reason


def test_the_gate_is_the_key_that_used_to_guard_nothing():
    """``canManageStaffPermissions`` now defends a real mutation.

    A membership that can read the roster but not administer permissions is
    refused, which is the first time that key means anything.
    """
    roster_only = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStaff": True,
        "canManageStaff": True,
    }
    client, school, _, target = _setup(admin_permissions=roster_only)

    response = client.patch(
        _url(school, target),
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_nobody_grants_a_permission_they_do_not_hold():
    """Same rule as the join-request grant, same reason.

    Without it a secretariat with permission administration could promote a
    colleague past themselves and work through that account.
    """
    without_money = {**MANAGER_WORK_PERMISSIONS, "canViewFinances": False}
    without_money["canManageFinances"] = False
    client, school, _, target = _setup(admin_permissions=without_money)

    response = client.patch(
        _url(school, target),
        {"permissions": MANAGER_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    assert "Finanse" in response.data["detail"]
    target.refresh_from_db()
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_an_admin_cannot_edit_their_own_permissions():
    """One click away from locking yourself out of your own school, with no
    second admin guaranteed to undo it."""
    client, school, admin_membership, _ = _setup()

    response = client.patch(
        _url(school, admin_membership),
        {"permissions": EMPTY_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    admin_membership.refresh_from_db()
    assert admin_membership.permissions == MANAGER_WORK_PERMISSIONS


def test_a_membership_from_another_school_is_not_reachable():
    client, _, _, _ = _setup()
    other_school = create_school("OSK Obca")
    outsider = SchoolStaffMembership.objects.create(
        user=create_user("outsider@example.com"),
        school=other_school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.patch(
        _url(other_school, outsider),
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 404
    outsider.refresh_from_db()
    assert outsider.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_a_named_preset_resolves_to_the_full_map_server_side():
    """L26-MOB-S03: a screen too small for a 35-checkbox grid sends the role name.

    Resolving it here keeps one statement of the policy. A client carrying its own
    copy of the preset grants the wrong thing silently the first time the two
    drift, instead of failing loudly.
    """
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        {"preset": "OFFICE"},
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.permissions == normalize_work_permissions(OFFICE_WORK_PERMISSIONS)


def test_a_preset_revokes_just_like_an_explicit_map():
    # The preset is the whole map, so switching a manager down to an instructor
    # has to take the manager's keys away rather than leave them standing.
    client, school, _, target = _setup()
    target.permissions = MANAGER_WORK_PERMISSIONS
    target.save(update_fields=["permissions"])

    response = client.patch(
        _url(school, target),
        {"preset": "INSTRUCTOR"},
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.permissions == normalize_work_permissions(INSTRUCTOR_WORK_PERMISSIONS)
    assert target.permissions["canManageStaffPermissions"] is False


def test_a_preset_cannot_escalate_beyond_the_actor():
    # Same ceiling as the explicit map: the preset is a shorthand for a payload,
    # not a way around reject_permission_escalation.
    client, school, _, target = _setup(admin_permissions=OFFICE_WORK_PERMISSIONS)

    response = client.patch(
        _url(school, target),
        {"preset": "OWNER"},
        format="json",
    )

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_a_preset_and_an_explicit_map_together_are_rejected():
    # Two sources for one decision; honouring either silently would make the
    # other look applied when it was not.
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        {"preset": "INSTRUCTOR", "permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 400


def test_a_request_carrying_neither_is_rejected():
    client, school, _, target = _setup()

    response = client.patch(_url(school, target), {}, format="json")

    assert response.status_code == 400
