"""UST-01, an admin can edit an existing membership's permissions.

Until now ``canManageStaffPermissions`` guarded nothing: permissions were
written once at approval and no endpoint could change them, so the key hid a
feature that did not exist. These tests pin the endpoint that gives it a job,
the audit trail it leaves, and the two things it must refuse.
"""

import pytest

from apps.schools.models import (
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    normalize_work_permissions,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _setup(admin_permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school()
    admin = create_user("permissions-admin@example.com")
    colleague = create_user("permissions-colleague@example.com")
    admin_membership = create_membership(admin, school, admin_permissions)
    # School-wide on purpose: these tests grant office and owner keys, which the
    # card refuses next to the "own rows" scope the helper would derive for an
    # instructor (QA-26). Reach is not the subject here, the map is.
    target = create_membership(
        colleague,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(admin)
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


def test_the_two_new_statutory_permissions_are_editable_like_any_other():
    """QA-SEC-003: `canSignCompletionCertificate` and `canManageSchoolOperations`
    are ordinary work-permission keys, granted and revoked through this same
    endpoint, the same way as the 34 keys that already existed."""
    client, school, _, target = _setup()

    response = client.patch(
        _url(school, target),
        {
            "permissions": {
                **INSTRUCTOR_WORK_PERMISSIONS,
                "canSignCompletionCertificate": True,
                "canManageSchoolOperations": True,
            }
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["permissions"]["canSignCompletionCertificate"] is True
    assert response.data["permissions"]["canManageSchoolOperations"] is True
    target.refresh_from_db()
    assert target.permissions["canSignCompletionCertificate"] is True
    assert target.permissions["canManageSchoolOperations"] is True


def test_nobody_grants_the_new_statutory_permissions_they_do_not_hold():
    without_operations = {**MANAGER_WORK_PERMISSIONS, "canManageSchoolOperations": False}
    client, school, _, target = _setup(admin_permissions=without_operations)

    response = client.patch(
        _url(school, target),
        {"permissions": MANAGER_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    assert response.data["codes"] == "permissions_beyond_own"
    assert "Zamykanie kursów i raport szkoły" in response.data["detail"]
    target.refresh_from_db()
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS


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


def test_escalation_denial_names_the_permission_as_the_toggle_screen_does():
    """QA-WEB-046: the denial message and the permission toggle it refers to
    must share one label, or the person asked to request the missing
    permission cannot find its name on the list."""
    without_documentation = {
        **MANAGER_WORK_PERMISSIONS,
        "canEditLessonDocumentation": False,
    }
    client, school, _, target = _setup(admin_permissions=without_documentation)

    response = client.patch(
        _url(school, target),
        {"permissions": MANAGER_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    assert response.data["codes"] == "permissions_beyond_own"
    assert "Zarządzanie dokumentacją lekcji" in response.data["detail"]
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
    outsider = create_membership(
        create_user("outsider@example.com"),
        other_school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.patch(
        _url(other_school, outsider),
        {"permissions": OFFICE_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 404
    outsider.refresh_from_db()
    assert outsider.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_a_staff_uuid_from_another_school_is_not_reachable():
    """The caller stays in their own school and names somebody else's member.

    The test above puts the other school in the URL, so the shared membership
    lookup answers before the target filter is ever consulted, and that test
    still passes with the filter deleted. This is the request that reaches it.
    """
    client, school, _, _ = _setup()
    outsider = create_membership(
        create_user("permissions-cross-school@example.com"),
        create_school("OSK Obca Uprawnienia"),
        INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = client.patch(
        _url(school, outsider), {"permissions": OFFICE_WORK_PERMISSIONS}, format="json"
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


def test_the_last_full_access_member_cannot_be_stripped_to_nothing():
    """QA-WEB-039: revoking was never checked at all.

    ``reject_permission_escalation`` only ever looked at the keys being
    granted, so a colleague who could not grant a single permission above
    their own could still zero out the owner's, and the panel gave nobody a
    way back in afterwards.
    """
    school = create_school()
    owner = create_user("owner-039@example.com")
    secretary = create_user("secretary-039@example.com")
    owner_membership = create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        secretary,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
    )
    client = authenticated_client(secretary)

    response = client.patch(
        _url(school, owner_membership),
        {"permissions": EMPTY_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    assert response.data["codes"] == "last_full_access_removal"
    owner_membership.refresh_from_db()
    assert owner_membership.permissions == MANAGER_WORK_PERMISSIONS


def test_a_full_access_member_can_be_edited_down_when_another_one_remains():
    """Same write as above, except a second full-access colleague is still
    there to catch the school - so it goes through."""
    school = create_school()
    owner = create_user("owner-039b@example.com")
    manager = create_user("manager-039b@example.com")
    secretary = create_user("secretary-039b@example.com")
    owner_membership = create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        secretary,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
    )
    client = authenticated_client(secretary)

    response = client.patch(
        _url(school, owner_membership),
        {"permissions": EMPTY_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 200
    owner_membership.refresh_from_db()
    assert owner_membership.permissions == EMPTY_WORK_PERMISSIONS


def test_a_suspended_full_access_member_does_not_count_as_the_last_one():
    """A suspended membership cannot act, so it cannot be the school's
    remaining safety net either."""
    school = create_school()
    owner = create_user("owner-039c@example.com")
    suspended_owner = create_user("suspended-039c@example.com")
    secretary = create_user("secretary-039c@example.com")
    owner_membership = create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    create_membership(
        suspended_owner,
        school,
        MANAGER_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.SUSPENDED,
    )
    create_membership(
        secretary,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
    )
    client = authenticated_client(secretary)

    response = client.patch(
        _url(school, owner_membership),
        {"permissions": EMPTY_WORK_PERMISSIONS},
        format="json",
    )

    assert response.status_code == 403
    owner_membership.refresh_from_db()
    assert owner_membership.permissions == MANAGER_WORK_PERMISSIONS
