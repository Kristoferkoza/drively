"""Transition service for ``SchoolStaffMembership``.

The only place allowed to write ``status`` or ``permissions``: a direct assignment would skip the matrix, reactivate a revoked membership and leave no audit trail.
"""

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.common.db_scope import set_current_school

from ..models import (
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)
from ..permission_key_sets import OFFICE_DOCUMENTATION_KEYS, SCHOOL_REACH_KEYS
from ..permissions import (
    EMPTY_WORK_PERMISSIONS,
    WORK_PERMISSION_LABELS,
    has_work_permission,
    normalize_work_permissions,
)
from ..selectors.common import get_active_staff_memberships
from ..selectors.staff import has_full_staff_access

# `revoked` is terminal and no state moves backwards into `invited`/`pending`.
# Same-state calls never reach here: they are a no-op before the matrix.
_ALLOWED_TRANSITIONS: dict[str, set[str]] = {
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

    Same-state calls write nothing, so re-approving an active membership is idempotent.
    """
    from_status = membership.status
    if from_status == to_status:
        return membership

    allowed = _ALLOWED_TRANSITIONS.get(from_status, set())
    if to_status not in allowed:
        from_label = SchoolStaffMembershipStatus(from_status).label
        to_label = SchoolStaffMembershipStatus(to_status).label
        raise ValidationError(
            f"Nie można zmienić statusu pracownika z „{from_label}” na „{to_label}”. "
            "Odśwież stronę i sprawdź aktualny status.",
            code="invalid_status_transition",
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

    An unchanged set writes nothing, so re-applying a preset makes no audit noise.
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


def set_membership_teaching(
    membership: SchoolStaffMembership,
    *,
    categories: list[str],
    instructor_record_number: str,
    actor=None,
) -> SchoolStaffMembership:
    """Replace the categories an instructor teaches and their record number, and record the change.

    An unchanged pair writes nothing, so saving the dialog as it opened makes no audit noise.
    """
    before = {
        "categories": list(membership.categories or []),
        "instructorRecordNumber": membership.instructor_record_number,
    }
    after = {"categories": list(categories), "instructorRecordNumber": instructor_record_number}
    if before == after:
        return membership

    membership.categories = after["categories"]
    membership.instructor_record_number = instructor_record_number
    membership.save(update_fields=["categories", "instructor_record_number", "updated_at"])

    SchoolStaffMembershipAudit.objects.create(
        membership=membership,
        actor=actor,
        action=SchoolStaffMembershipAuditAction.TEACHING_CHANGED,
        from_teaching=before,
        to_teaching=after,
    )
    return membership


def reject_permission_escalation(actor_membership, granted):
    """Nobody hands out access they do not hold themselves.

    Managing staff is holdable without finances or settings, so without this the holder could approve a second account as owner and walk in through the door it just built.
    """
    actor_permissions = actor_membership.permissions or {}
    exceeded = [key for key, value in granted.items() if value and not actor_permissions.get(key)]
    if not exceeded:
        return

    names = ", ".join(WORK_PERMISSION_LABELS.get(key, key) for key in exceeded)
    raise PermissionDenied(
        f"Nie możesz nadać uprawnień, których sam nie masz: {names}.", code="permissions_beyond_own"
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

    The key check above cannot see this field, so without it a branch-scoped editor could grant a colleague the whole school; branch assignments are checked the same way.
    """
    actor_scope = getattr(actor_membership, "data_scope", SchoolStaffDataScope.OWN)
    if _SCOPE_RANK.get(granted_scope, 0) > _SCOPE_RANK.get(actor_scope, 0):
        raise PermissionDenied(
            "Nie możesz nadać szerszego zakresu danych, niż masz sam.", code="scope_beyond_own"
        )

    if not granted_branch_ids or actor_scope == SchoolStaffDataScope.SCHOOL:
        return

    actor_branch_ids = set(actor_membership.branches.values_list("id", flat=True))
    outside = set(granted_branch_ids) - actor_branch_ids
    if outside:
        raise PermissionDenied(
            "Nie możesz przypisać oddziałów, do których sam nie masz dostępu.",
            code="branches_beyond_own",
        )


def scope_contradictions(permissions, data_scope) -> list[str]:
    """Keys that reach the whole school while ``data_scope`` says own rows only.

    Empty outside ``OWN``, and the documentation keys count only for somebody who teaches nothing, because ``canTeachLessons`` is what narrows them to own lessons.
    """
    if data_scope != SchoolStaffDataScope.OWN:
        return []
    resolved = normalize_work_permissions(permissions)
    keys = [key for key in SCHOOL_REACH_KEYS if resolved[key]]
    if not has_work_permission(resolved, "canTeachLessons"):
        keys.extend(key for key in OFFICE_DOCUMENTATION_KEYS if resolved[key])
    return keys


def reject_scope_contradiction(permissions, data_scope):
    """Refuse a membership whose reach and permissions contradict each other.

    Named key by key, so the person at the access card knows which control to move.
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
        },
        code="scope_contradicts_permissions",
    )


def resolve_approval_reach(actor_membership, granted):
    """The reach an approval writes next to the preset it grants, as ``(scope, branch_ids)``.

    Own-row presets land with ``OWN``; one carrying a whole-school key takes the approver's own reach instead, never more, since ``OWN`` beside it is refused above.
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


def lock_active_school_memberships(school_id) -> list[SchoolStaffMembership]:
    """Every active membership of the school, locked in ``pk`` order before the target row, so
    two admins revoking each other's full access serialize instead of deadlocking.
    """

    return list(
        SchoolStaffMembership.objects.select_for_update()
        .filter(school_id=school_id, status=SchoolStaffMembershipStatus.ACTIVE)
        .order_by("pk")
    )


def _another_full_access_holder(membership) -> bool:
    # A deleted account keeps its membership for the staff list, but nobody can
    # sign in with it any more, so it holds the school for nobody.
    return any(
        has_full_staff_access(other.permissions) and other.user.is_active
        for other in lock_active_school_memberships(membership.school_id)
        if other.pk != membership.pk
    )


def reject_last_full_access_removal(membership, new_permissions):
    """Refuse a write that would leave the school with nobody holding full access.

    Blocks only the last holder, because a colleague could otherwise zero the owner's keys and leave nobody able to reach the editor that would undo it.
    """
    if not has_full_staff_access(membership.permissions):
        return
    if has_full_staff_access(new_permissions):
        return

    if _another_full_access_holder(membership):
        return

    raise PermissionDenied(
        "Nie możesz odebrać pełnego dostępu ostatniej osobie, która go ma. "
        "Najpierw nadaj pełny dostęp komuś innemu, a dopiero potem zmień te uprawnienia.",
        code="last_full_access_removal",
    )


def reject_last_full_access_status_change(membership, to_status):
    """Suspending or revoking is a second door to the same room.

    It takes the same full access away without touching a key, and revoking is terminal, so not even the self-service ``join_code`` path undoes it.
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

    if _another_full_access_holder(membership):
        return

    raise PermissionDenied(
        "Nie możesz zawiesić ani zakończyć członkostwa ostatniej osoby z pełnym "
        "dostępem. Najpierw nadaj pełny dostęp komuś innemu.",
        code="last_full_access_status_change",
    )


def reject_last_full_access_account_deletion(user):
    """Deleting the account is a third door to the same room, once per school the person runs."""
    for membership in get_active_staff_memberships(user):
        if not has_full_staff_access(membership.permissions):
            continue
        # The colleagues' memberships sit behind the school scope, and this
        # membership is the proof of it.
        set_current_school(membership.school_id)
        if _another_full_access_holder(membership):
            continue
        raise PermissionDenied(
            "Nie możesz usunąć konta, bo jesteś ostatnią osobą z pełnym dostępem "
            f"w szkole {membership.school.name}. Najpierw nadaj pełny dostęp komuś "
            "innemu, żeby szkoła nie została bez nikogo, kto nią zarządza.",
            code="last_full_access_account_deletion",
        )


def get_or_create_pending_membership(*, user, school) -> SchoolStaffMembership:
    """The membership an approval writes into, created empty when there is none.

    Created with nothing: a pending membership is a placeholder, and the permissions arrive with the approval that follows in the same transaction, never before somebody chose them.
    """

    membership, _ = SchoolStaffMembership.objects.get_or_create(
        user=user,
        school=school,
        defaults={
            "permissions": EMPTY_WORK_PERMISSIONS,
            "status": SchoolStaffMembershipStatus.PENDING,
            "data_scope": SchoolStaffDataScope.OWN,
        },
    )
    return membership
