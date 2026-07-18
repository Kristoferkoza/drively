import pytest

from apps.schools.models import (
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
)
from apps.schools.services.membership import set_membership_permissions
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _membership(permissions=None):
    user = create_user("perm-member@example.com")
    school = create_school()
    return SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=permissions or {},
    )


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
