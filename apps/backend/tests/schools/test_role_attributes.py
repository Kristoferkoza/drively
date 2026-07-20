"""ABAC-01 slice 1 — role attributes (is_*) derived from the permission preset.

`resolve_role_attributes` mirrors the web role heuristic exactly, so the 0066
backfill reproduces today's role tiers without granting any new permission. In
this expand phase the attributes are not yet read for authorization; new
memberships stay deny-by-default until a consumer slice sets them.
"""

import pytest

from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    resolve_role_attributes,
)
from tests.helpers.schools import create_school, create_user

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
    # The resolver never invents permission keys — it only reads them.
    perms = {**EMPTY_WORK_PERMISSIONS, "canTeachLessons": True}
    attrs = resolve_role_attributes(perms)
    assert attrs == {**_NONE, "is_instructor": True}


def test_new_membership_does_not_auto_derive_attributes():
    """Expand phase: is_* are set only by the 0066 backfill (existing rows) or a
    later consumer slice. A membership created now with a full preset still
    starts deny-by-default — nothing reads is_* for authorization yet."""
    membership = SchoolStaffMembership.objects.create(
        user=create_user("role-attrs@example.com"),
        school=create_school("OSK Role"),
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    assert not any(
        [
            membership.is_owner,
            membership.is_manager,
            membership.is_office,
            membership.is_instructor,
        ]
    )
