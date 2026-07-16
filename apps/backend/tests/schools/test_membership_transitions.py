import pytest
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipStatus,
)
from apps.schools.services.membership import transition_membership_status
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _membership(status):
    user = create_user(f"{status}-member@example.com")
    school = create_school()
    return SchoolStaffMembership.objects.create(user=user, school=school, status=status)


@pytest.mark.parametrize(
    "from_status,to_status",
    [
        (SchoolStaffMembershipStatus.INVITED, SchoolStaffMembershipStatus.ACTIVE),
        (SchoolStaffMembershipStatus.PENDING, SchoolStaffMembershipStatus.ACTIVE),
        (SchoolStaffMembershipStatus.ACTIVE, SchoolStaffMembershipStatus.SUSPENDED),
        (SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.ACTIVE),
        (SchoolStaffMembershipStatus.ACTIVE, SchoolStaffMembershipStatus.REVOKED),
        (SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.REVOKED),
    ],
)
def test_allowed_transitions_apply_and_write_audit_entry(from_status, to_status):
    membership = _membership(from_status)
    actor = create_user("actor@example.com")

    transition_membership_status(membership, to_status, actor=actor, reason="test")

    membership.refresh_from_db()
    assert membership.status == to_status
    entry = SchoolStaffMembershipAudit.objects.get(membership=membership)
    assert entry.from_status == from_status
    assert entry.to_status == to_status
    assert entry.actor == actor
    assert entry.reason == "test"


@pytest.mark.parametrize(
    "from_status,to_status",
    [
        (SchoolStaffMembershipStatus.REVOKED, SchoolStaffMembershipStatus.ACTIVE),
        (SchoolStaffMembershipStatus.REVOKED, SchoolStaffMembershipStatus.SUSPENDED),
        (SchoolStaffMembershipStatus.REVOKED, SchoolStaffMembershipStatus.INVITED),
        (SchoolStaffMembershipStatus.ACTIVE, SchoolStaffMembershipStatus.INVITED),
        (SchoolStaffMembershipStatus.ACTIVE, SchoolStaffMembershipStatus.PENDING),
        (SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.INVITED),
        (SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.PENDING),
    ],
)
def test_blocked_transitions_raise_and_leave_status_unchanged(from_status, to_status):
    membership = _membership(from_status)

    with pytest.raises(ValidationError):
        transition_membership_status(membership, to_status)

    membership.refresh_from_db()
    assert membership.status == from_status
    assert not SchoolStaffMembershipAudit.objects.filter(membership=membership).exists()


def test_same_state_transition_is_idempotent_no_op():
    membership = _membership(SchoolStaffMembershipStatus.ACTIVE)

    result = transition_membership_status(membership, SchoolStaffMembershipStatus.ACTIVE)

    assert result is membership
    membership.refresh_from_db()
    assert membership.status == SchoolStaffMembershipStatus.ACTIVE
    assert not SchoolStaffMembershipAudit.objects.filter(membership=membership).exists()
