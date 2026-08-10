"""Transition service for ``SchoolStaffMembership``.

This module is the only place in the codebase allowed to write to
``SchoolStaffMembership.status`` or ``SchoolStaffMembership.permissions``.
Every status transition is validated against an explicit matrix and, when it
actually changes the status, recorded in ``SchoolStaffMembershipAudit``.
Permissions changes go through ``set_membership_permissions``, which records a
``PERMISSIONS_CHANGED`` audit entry with the before/after attributes. Call
sites that used to assign ``status`` or ``permissions`` directly (for example
the join-request approval flow) must call these services instead, so that an
invalid or unsafe status transition - most importantly reactivating a revoked
membership - is rejected rather than silently applied, and every permissions
change leaves an accountability trail.
"""

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ..models.choices import SchoolStaffMembershipAuditAction, SchoolStaffMembershipStatus
from ..models.staff import SchoolStaffMembership, SchoolStaffMembershipAudit
from ..permissions import WORK_PERMISSION_LABELS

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


def set_membership_permissions(
    membership: SchoolStaffMembership,
    permissions: dict,
    *,
    actor=None,
    reason: str = "",
) -> SchoolStaffMembership:
    """Replace ``membership.permissions`` and record the change.

    This is the only place allowed to mutate a membership's permission
    attributes. When the new permissions are equal to the current ones it is an
    idempotent no-op (no save, no audit entry), so re-applying the same preset -
    for example when re-approving a join request - does not create noise. Any
    real change writes a ``PERMISSIONS_CHANGED`` audit entry capturing the
    before and after attributes.
    """
    old_permissions = membership.permissions or {}
    new_permissions = permissions or {}
    if old_permissions == new_permissions:
        return membership

    membership.permissions = new_permissions
    membership.save(update_fields=["permissions", "updated_at"])

    SchoolStaffMembershipAudit.objects.create(
        membership=membership,
        actor=actor,
        action=SchoolStaffMembershipAuditAction.PERMISSIONS_CHANGED,
        from_permissions=old_permissions,
        to_permissions=new_permissions,
        reason=reason,
    )
    return membership


def reject_permission_escalation(actor_membership, granted):
    """Nobody hands out access they do not hold themselves.

        Both doors into a permission set are gated on managing staff, which a
        membership can hold without holding finances or settings. Without this check
        the holder could register a second account, join with the school code,
        approve it as the owner preset, and walk in through the door it just built
    , or simply edit an existing colleague up and use their account. The owner
        exception from the ABAC decisions needs no special case: an owner already
        holds everything, so nothing is ever above them.
    """
    actor_permissions = actor_membership.permissions or {}
    exceeded = [key for key, value in granted.items() if value and not actor_permissions.get(key)]
    if not exceeded:
        return

    names = ", ".join(WORK_PERMISSION_LABELS.get(key, key) for key in exceeded)
    raise PermissionDenied(
        f"Nie możesz nadać uprawnień, których sam nie masz: {names}.",
    )
