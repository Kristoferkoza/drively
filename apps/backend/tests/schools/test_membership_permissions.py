import pytest
from rest_framework.exceptions import PermissionDenied

from apps.schools.models import (
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
)
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.staff import has_full_staff_access
from apps.schools.services.membership import set_membership_permissions
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _membership(permissions=None):
    user = create_user("perm-member@example.com")
    school = create_school()
    return create_membership(user, school, permissions or {})


def test_permissions_change_writes_audit_entry_with_before_and_after():
    membership = _membership({"canManageStudents": True})
    actor = create_user("actor@example.com")

    set_membership_permissions(
        membership,
        {"canManageStudents": True, "canViewFinances": True},
        actor=actor,
        reason="grant finance",
    )

    membership.refresh_from_db()
    assert membership.permissions == {
        "canManageStudents": True,
        "canViewFinances": True,
    }
    entry = SchoolStaffMembershipAudit.objects.get(membership=membership)
    assert entry.action == SchoolStaffMembershipAuditAction.PERMISSIONS_CHANGED
    assert entry.from_permissions == {"canManageStudents": True}
    assert entry.to_permissions == {"canManageStudents": True, "canViewFinances": True}
    assert entry.from_status == ""
    assert entry.to_status == ""
    assert entry.actor == actor
    assert entry.reason == "grant finance"


def test_permissions_change_from_empty_records_empty_before():
    membership = _membership({})

    set_membership_permissions(membership, {"canManageStudents": True})

    entry = SchoolStaffMembershipAudit.objects.get(membership=membership)
    assert entry.from_permissions == {}
    assert entry.to_permissions == {"canManageStudents": True}


def test_permissions_no_op_when_unchanged_leaves_no_audit_entry():
    membership = _membership({"canManageStudents": True})

    result = set_membership_permissions(membership, {"canManageStudents": True})

    assert result is membership
    assert not SchoolStaffMembershipAudit.objects.filter(membership=membership).exists()


def test_stripping_the_last_full_access_member_is_refused():
    """QA-WEB-039: full access is a permission set like any other and used to
    be revocable with no floor, including down to nothing, with no other
    membership left in the school to hold it."""
    membership = _membership(OWNER_WORK_PERMISSIONS)

    with pytest.raises(PermissionDenied):
        set_membership_permissions(membership, EMPTY_WORK_PERMISSIONS)

    membership.refresh_from_db()
    assert membership.permissions == OWNER_WORK_PERMISSIONS
    assert not SchoolStaffMembershipAudit.objects.filter(membership=membership).exists()


def test_stripping_full_access_is_allowed_when_another_member_still_holds_it():
    school = create_school()
    membership = create_membership(
        create_user("owner-membership-perm@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
    )
    create_membership(
        create_user("second-owner-membership-perm@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
    )

    result = set_membership_permissions(membership, EMPTY_WORK_PERMISSIONS)

    assert result is membership
    membership.refresh_from_db()
    assert membership.permissions == EMPTY_WORK_PERMISSIONS


def test_the_owner_preset_is_still_recognised_as_full_access():
    """Pins the assumption the floor above relies on.

    ``has_full_staff_access`` requires every key in ``WORK_PERMISSION_KEYS``
    to be true. ``OWNER_WORK_PERMISSIONS`` is spelled out key by key on
    purpose (a new permission is never auto-granted to it), so a key added to
    one list without the other silently turns every owner into a non-full-
    access membership and the floor above stops protecting anyone, with
    nothing failing loudly to say so.
    """
    assert has_full_staff_access(OWNER_WORK_PERMISSIONS) is True
