"""ABAC-01 slice 1, role attributes (is_*) derived from the permission preset.

`resolve_role_attributes` mirrors the web role heuristic exactly, so the 0066
backfill reproduces today's role tiers without granting any new permission. In
this expand phase the attributes are not yet read for authorization; new
memberships stay deny-by-default until a consumer slice sets them.
"""

import pytest

from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    get_role_attributes,
    resolve_role_attributes,
)
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

_NONE = {"is_owner": False, "is_manager": False, "is_office": False, "is_instructor": False}


def test_manager_preset_resolves_to_full_access_attributes():
    assert resolve_role_attributes(MANAGER_WORK_PERMISSIONS) == {
        "is_owner": True,
        "is_manager": True,
        "is_office": True,
        "is_instructor": True,
    }


def test_instructor_preset_resolves_to_instructor_only():
    assert resolve_role_attributes(INSTRUCTOR_WORK_PERMISSIONS) == {
        "is_owner": False,
        "is_manager": False,
        "is_office": False,
        "is_instructor": True,
    }


def test_empty_and_none_permissions_resolve_to_no_attributes():
    assert resolve_role_attributes(EMPTY_WORK_PERMISSIONS) == _NONE
    assert resolve_role_attributes(None) == _NONE


def test_office_tier_without_manager_or_owner():
    perms = {**EMPTY_WORK_PERMISSIONS, "canManageStudents": True}
    assert resolve_role_attributes(perms) == {
        "is_owner": False,
        "is_manager": False,
        "is_office": True,
        "is_instructor": False,
    }


def test_owner_requires_every_full_access_key():
    # Missing one owner key → not owner, but still manager via canManageStaff.
    perms = {**MANAGER_WORK_PERMISSIONS, "canManageLessons": False}
    attrs = resolve_role_attributes(perms)
    assert attrs["is_owner"] is False
    assert attrs["is_manager"] is True


def test_resolve_role_attributes_grants_no_permission_expansion():
    # The resolver never invents permission keys, it only reads them.
    perms = {**EMPTY_WORK_PERMISSIONS, "canTeachLessons": True}
    attrs = resolve_role_attributes(perms)
    assert attrs == {**_NONE, "is_instructor": True}


def test_the_two_statutory_permissions_grant_no_role_attribute():
    """QA-SEC-003: `canSignCompletionCertificate` and `canManageSchoolOperations`
    are ordinary permission keys, not part of `_MANAGER_PERMISSION_KEYS`. Holding
    either (or both) does not make a membership read as manager/owner/office -
    the role badge and the two new gates are independent by construction."""
    perms = {
        **EMPTY_WORK_PERMISSIONS,
        "canSignCompletionCertificate": True,
        "canManageSchoolOperations": True,
    }
    assert resolve_role_attributes(perms) == _NONE


def test_role_attributes_follow_a_membership_permissions():
    """Replaces the expand-phase test that pinned the columns starting empty.

    Those columns are gone (ABAC-02). They stayed ``False`` forever because
    nothing recomputed them, which broke an instructor lookup and a
    classification rule that trusted them, so a role is now read from
    ``permissions`` and cannot lag behind it.
    """
    membership = create_membership(
        create_user("role-attrs@example.com"),
        create_school("OSK Role"),
        MANAGER_WORK_PERMISSIONS,
    )

    assert get_role_attributes(membership)["is_manager"] is True

    membership.permissions = {**EMPTY_WORK_PERMISSIONS, "canTeachLessons": True}
    attributes = get_role_attributes(membership)
    assert attributes == {**_NONE, "is_instructor": True}
