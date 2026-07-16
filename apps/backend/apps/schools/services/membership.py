"""Transition service for ``SchoolStaffMembership.status``.

This module is the only place in the codebase allowed to write to
``SchoolStaffMembership.status``. Every transition is validated against an
explicit matrix and, when it actually changes the status, recorded in
``SchoolStaffMembershipAudit``. Call sites that used to assign ``status``
directly (for example the join-request approval flow) must call
``transition_membership_status`` instead so an invalid or unsafe transition -
most importantly reactivating a revoked membership - is rejected rather than
silently applied.
"""

from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models.choices import SchoolStaffMembershipAuditAction, SchoolStaffMembershipStatus
from ..models.staff import SchoolStaffMembership, SchoolStaffMembershipAudit

# `revoked` is a terminal state: it has no outgoing transitions, including
# back to `active`. Moving backwards from `active`/`suspended` into
# `invited`/`pending` is never allowed. Same-state "transitions" are handled
# as an idempotent no-op before this matrix is consulted.
_ALLOWED_TRANSITIONS = {
    SchoolStaffMembershipStatus.INVITED: {
        SchoolStaffMembershipStatus.ACTIVE,
        SchoolStaffMembershipStatus.REVOKED,
    },
    SchoolStaffMembershipStatus.PENDING: {
        SchoolStaffMembershipStatus.ACTIVE,
        SchoolStaffMembershipStatus.REVOKED,
    },
    SchoolStaffMembershipStatus.ACTIVE: {
        SchoolStaffMembershipStatus.SUSPENDED,
        SchoolStaffMembershipStatus.REVOKED,
    },
    SchoolStaffMembershipStatus.SUSPENDED: {
        SchoolStaffMembershipStatus.ACTIVE,
        SchoolStaffMembershipStatus.REVOKED,
    },
    SchoolStaffMembershipStatus.REVOKED: set(),
}


def transition_membership_status(
    membership: SchoolStaffMembership,
    to_status: str,
    *,
    actor=None,
    reason: str = "",
) -> SchoolStaffMembership:
    """Move ``membership`` to ``to_status`` or raise a domain ``ValidationError``.

    Same-state calls are a no-op (no save, no audit entry) so re-approving an
    already active membership stays idempotent instead of failing.
    """
    from_status = membership.status
    if from_status == to_status:
        return membership

    allowed = _ALLOWED_TRANSITIONS.get(from_status, set())
    if to_status not in allowed:
        raise ValidationError(
            f"Niedozwolone przejście statusu członkostwa: {from_status} -> {to_status}."
        )

    now = timezone.now()
    membership.status = to_status
    update_fields = ["status", "updated_at"]
    if to_status == SchoolStaffMembershipStatus.ACTIVE:
        membership.accepted_at = now
        update_fields.append("accepted_at")
    if to_status == SchoolStaffMembershipStatus.REVOKED:
        membership.revoked_at = now
        update_fields.append("revoked_at")
    membership.save(update_fields=update_fields)

    SchoolStaffMembershipAudit.objects.create(
        membership=membership,
        actor=actor,
        action=SchoolStaffMembershipAuditAction.STATE_CHANGED,
        from_status=from_status,
        to_status=to_status,
        reason=reason,
    )
    return membership
