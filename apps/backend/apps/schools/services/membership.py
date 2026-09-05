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

from ..models.choices import (
    SchoolStaffDataScope,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)
from ..models.staff import SchoolStaffMembership, SchoolStaffMembershipAudit
from ..permissions import (
    OFFICE_DOCUMENTATION_KEYS,
    SCHOOL_REACH_KEYS,
    WORK_PERMISSION_LABELS,
    normalize_work_permissions,
)
from ..selectors.staff import has_full_staff_access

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

    reject_last_full_access_status_change(membership, to_status)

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

    reject_last_full_access_removal(membership, new_permissions)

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


# Widest first. A scope is granted "beyond the actor" when it sits above theirs
# on this ladder, which is the same comparison the permission check above makes
# key by key, applied to the one field that is not a key.
_SCOPE_RANK = {
    SchoolStaffDataScope.OWN: 0,
    SchoolStaffDataScope.BRANCHES: 1,
    SchoolStaffDataScope.SCHOOL: 2,
}


def reject_data_scope_escalation(actor_membership, granted_scope, granted_branch_ids=None):
    """Nobody hands out reach they do not hold themselves.

    The permission check above compares boolean keys and cannot see this field,
    so without it the whole guard has a hole exactly the width of the second
    dimension: a branch-scoped member who may edit permissions could give a
    colleague the whole school, then use that account. Branch assignments are
    checked the same way, because "these branches" is only a restriction while
    the branches are ones the actor can already reach.
    """
    actor_scope = getattr(actor_membership, "data_scope", SchoolStaffDataScope.OWN)
    if _SCOPE_RANK.get(granted_scope, 0) > _SCOPE_RANK.get(actor_scope, 0):
        raise PermissionDenied(
            "Nie możesz nadać szerszego zakresu danych, niż masz sam.",
        )

    if not granted_branch_ids or actor_scope == SchoolStaffDataScope.SCHOOL:
        return

    actor_branch_ids = set(actor_membership.branches.values_list("id", flat=True))
    outside = set(granted_branch_ids) - actor_branch_ids
    if outside:
        raise PermissionDenied(
            "Nie możesz przypisać oddziałów, do których sam nie masz dostępu.",
        )


def scope_contradictions(permissions, data_scope) -> list[str]:
    """Keys that reach the whole school while ``data_scope`` says own rows only.

    Empty for every scope but ``OWN``: a branch or school-wide member holding a
    whole-school key is the ordinary office configuration. The office
    documentation keys count only for somebody who teaches nothing, because
    ``canTeachLessons`` is what narrows them to the member's own lessons.
    """
    if data_scope != SchoolStaffDataScope.OWN:
        return []
    resolved = normalize_work_permissions(permissions)
    keys = [key for key in SCHOOL_REACH_KEYS if resolved[key]]
    if not resolved["canTeachLessons"]:
        keys.extend(key for key in OFFICE_DOCUMENTATION_KEYS if resolved[key])
    return keys


def reject_scope_contradiction(permissions, data_scope):
    """Refuse a membership whose reach and permissions contradict each other.

    The lists narrow to the member's own rows while the gate behind the key
    hands over the whole school's, so the pair is a misconfiguration rather
    than a state to serve (QA-26). Named key by key, the way the escalation
    refusal is, so the person at the access card knows which control to move.
    """
    keys = scope_contradictions(permissions, data_scope)
    if not keys:
        return
    names = ", ".join(WORK_PERMISSION_LABELS[key] for key in keys)
    raise ValidationError(
        {
            "detail": (
                "Zakres „tylko własne” nie łączy się z uprawnieniami o zasięgu "
                f"całej szkoły: {names}. Nadaj zakres oddziałów albo całej szkoły, "
                "albo odbierz te uprawnienia."
            )
        }
    )


def resolve_approval_reach(actor_membership, granted):
    """The reach an approval writes next to the preset it grants.

    A preset made of own-row keys (the instructor's) lands with ``OWN``, the
    narrowest reach there is. A preset carrying a whole-school key cannot: paired
    with ``OWN`` it is the contradiction refused above, so it lands with the
    approver's own reach, the school for a school-wide approver and the
    approver's branches for a branch one. Never more than the approver holds,
    which is the same rule ``reject_data_scope_escalation`` applies to the card.
    Returns ``(scope, branch_ids)``.
    """
    if not scope_contradictions(granted, SchoolStaffDataScope.OWN):
        return SchoolStaffDataScope.OWN, []
    actor_scope = getattr(actor_membership, "data_scope", SchoolStaffDataScope.OWN)
    # An approver scoped to their own rows has no reach to hand out, and the
    # preset needs one: the refusal names the keys, as it would on the card.
    reject_scope_contradiction(granted, actor_scope)
    if actor_scope == SchoolStaffDataScope.BRANCHES:
        return actor_scope, list(actor_membership.branches.values_list("id", flat=True))
    return actor_scope, []


def reject_last_full_access_removal(membership, new_permissions):
    """Refuse a write that would leave the school with nobody holding full access.

    ``reject_permission_escalation`` only ever looked at the keys being
    *granted*, so revoking was never checked at all: a colleague with
    ``canManageStaffPermissions`` could zero out the only membership that held
    every permission, including the owner's, and the panel gave nobody a way
    back in afterwards - editing your own permissions is refused for a
    different reason (above), and a membership with no permissions left can no
    longer reach the editor to fix anyone else's either (QA-WEB-039). This is
    the same floor ``docs/features/school-staff.md`` already draws around
    self-edits, applied to the case that decision did not consider: a
    colleague doing it to someone else.

    A no-op unless the write actually takes full access away from a
    membership that currently holds it, and even then only blocks when no
    other active membership in the school would still hold it afterwards.
    """
    if not has_full_staff_access(membership.permissions):
        return
    if has_full_staff_access(new_permissions):
        return

    other_active_memberships = SchoolStaffMembership.objects.filter(
        school_id=membership.school_id,
        status=SchoolStaffMembershipStatus.ACTIVE,
    ).exclude(pk=membership.pk)
    if any(has_full_staff_access(other.permissions) for other in other_active_memberships):
        return

    raise PermissionDenied(
        "Nie możesz odebrać pełnego dostępu ostatniej osobie, która go ma. "
        "Najpierw nadaj pełny dostęp komuś innemu, a dopiero potem zmień te uprawnienia.",
    )


def reject_last_full_access_status_change(membership, to_status):
    """Suspending or revoking is a second door to the same room (QA-WEB-039
    follow-up): it takes away the same full access as zeroing every
    permission, without touching a single permission key, so the guard on
    ``set_membership_permissions`` alone left it wide open. Revoking through
    this door is worse than zeroing permissions through the other one - it is
    a terminal state (``_ALLOWED_TRANSITIONS`` above), so even the
    self-service ``join_code`` path back in cannot undo it (QA-WEB-038).

    A no-op unless the transition actually takes an active membership with
    full access out of ``active``, and even then only blocks when no other
    active membership in the school would still hold full access afterwards.
    Mirrors ``reject_last_full_access_removal`` exactly; kept as a separate
    function because the two doors take different arguments (a status versus
    a permissions dict) and read clearer apart than behind a shared branch.
    """
    if to_status not in (
        SchoolStaffMembershipStatus.SUSPENDED,
        SchoolStaffMembershipStatus.REVOKED,
    ):
        return
    if membership.status != SchoolStaffMembershipStatus.ACTIVE:
        return
    if not has_full_staff_access(membership.permissions):
        return

    other_active_memberships = SchoolStaffMembership.objects.filter(
        school_id=membership.school_id,
        status=SchoolStaffMembershipStatus.ACTIVE,
    ).exclude(pk=membership.pk)
    if any(has_full_staff_access(other.permissions) for other in other_active_memberships):
        return

    raise PermissionDenied(
        "Nie możesz zawiesić ani zakończyć członkostwa ostatniej osoby z pełnym "
        "dostępem. Najpierw nadaj pełny dostęp komuś innemu.",
    )
