"""Layer one: capabilities resolved from the work-permission map.

A structured, per-module view of the *same* gating the panel already enforces:
each module's ``view``/``manage`` and each irreducible action wraps the existing
``*_PERMISSION_KEYS`` group from ``permissions.py``. Reusing those groups keeps
the resolved set in parity with today's permission gating for the permission-
gated modules, and ``manage`` implies ``view`` because the view groups already
contain the manage keys. Export of lesson documentation is its own irreducible
action, never folded into a broader module boolean.

Two live gates don't fit a single module boolean and are called out in-line:
availability has two distinct management gates (instructor-own vs school-wide),
modeled as two actions; and announcement *view* is membership-only (broader than
any permission), modeled here as manage-gated (stricter) pending reconciliation
at enforcement. ``reviews.manage`` has no live permission gate today, so it is
structural, not parity-verified.

Expand phase: nothing enforces on this yet (authz still reads the ``permissions``
dict). Consumers switch over in later slices.
"""

from collections.abc import Mapping
from typing import Any

from rest_framework.exceptions import PermissionDenied

from . import permissions as perms
from .models.choices import SchoolStaffDataScope

# module -> (view key group, manage key group). Empty manage group = the module
# has no manage capability (e.g. availability, chat); its export/use lives in actions.
_MODULE_KEYS: dict[str, tuple[tuple[str, ...], tuple[str, ...]]] = {
    "lessons": (perms.LESSON_VIEW_PERMISSION_KEYS, perms.LESSON_MANAGE_PERMISSION_KEYS),
    "students": (perms.STUDENT_VIEW_PERMISSION_KEYS, perms.STUDENT_MANAGE_PERMISSION_KEYS),
    "documents": (perms.DOCUMENT_VIEW_PERMISSION_KEYS, perms.DOCUMENT_MANAGE_PERMISSION_KEYS),
    "exams": (perms.EXAM_VIEW_PERMISSION_KEYS, perms.EXAM_MANAGE_PERMISSION_KEYS),
    "staff": (perms.STAFF_VIEW_PERMISSION_KEYS, perms.STAFF_MANAGE_PERMISSION_KEYS),
    "vehicles": (perms.VEHICLE_VIEW_PERMISSION_KEYS, perms.VEHICLE_MANAGE_PERMISSION_KEYS),
    "pricing": (perms.PRICING_VIEW_PERMISSION_KEYS, perms.PRICING_MANAGE_PERMISSION_KEYS),
    "reviews": (perms.REVIEW_VIEW_PERMISSION_KEYS, ("canManageReviews",)),
    "finances": (perms.FINANCE_VIEW_PERMISSION_KEYS, ("canManageFinances",)),
    "settings": (perms.SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS, ("canEditSchoolSettings",)),
    # NOTE (parity): the live announcement *view* gate is membership-only (every
    # active member, get_school_announcement_membership), not permission-gated.
    # Modeled here as manage-gated, so this capability's view is STRICTER than the
    # live system. Reconcile at enforcement (later slice): broaden to all members
    # or keep the membership-level view outside the capability model.
    "announcements": (("canManageAnnouncements",), ("canManageAnnouncements",)),
    # availability has TWO distinct live management gates (instructor-own vs
    # school-wide), so it has no single module-level manage, the two contexts
    # are actions below, each matching its live gate group exactly.
    "availability": (perms.AVAILABILITY_VIEW_PERMISSION_KEYS, ()),
    "chat": (perms.CHAT_PERMISSION_KEYS, ()),
}

# Irreducible actions (object x verb), the places silent over-grants hide.
# Documentation export and report export are deliberately distinct.
_ACTION_KEYS: dict[str, tuple[str, ...]] = {
    "view_lesson_documentation": perms.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
    "edit_lesson_documentation": perms.LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS,
    "sign_lesson_documentation": perms.LESSON_DOCUMENTATION_SIGN_PERMISSION_KEYS,
    # These three keep their capability names, which clients reference, but no
    # longer have a permission of their own: correction, export and the audit
    # log were all opened by canManageLessons as well, so the separate keys
    # could not be withheld from anyone who managed lessons. They now travel
    # with editing the documentation.
    "correct_lesson_documentation": perms.LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS,
    "view_lesson_documentation_audit": perms.LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS,
    "export_lesson_documentation": perms.LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS,
    "view_teaching_notes": perms.LESSON_TEACHING_NOTE_VIEW_PERMISSION_KEYS,
    "edit_teaching_notes": perms.LESSON_TEACHING_NOTE_EDIT_PERMISSION_KEYS,
    "manage_staff_permissions": ("canManageStaffPermissions",),
    # Two distinct availability management gates, each = its live gate group.
    "manage_own_availability": perms.INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS,
    "manage_school_availability": perms.SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS,
    # the two statutory / whole-school-operations keys, each its own
    # irreducible action for the same reason `manage_staff_permissions` is one -
    # the live gates (completion_certificates.py, course_closure.py,
    # object_scope.py, weekly_analytics_report.py) check the raw canX key
    # directly, this entry only keeps the capability model complete.
    "sign_completion_certificate": ("canSignCompletionCertificate",),
    "manage_school_operations": ("canManageSchoolOperations",),
}

CAPABILITY_MODULES = tuple(_MODULE_KEYS.keys())
CAPABILITY_ACTIONS = tuple(_ACTION_KEYS.keys())


def resolve_capabilities(permissions: Mapping[str, Any] | None) -> dict:
    """Return the resolved capability set for a work-permission map.

    ``{"modules": {name: {"view": bool, "manage": bool}}, "actions": {name: bool}}``.
    Parity with current gating: every value is ``has_any_work_permission`` over
    the same key group the panel checks today.
    """
    source = permissions or {}
    modules = {
        name: {
            "view": perms.has_any_work_permission(source, view_keys),
            "manage": perms.has_any_work_permission(source, manage_keys),
        }
        for name, (view_keys, manage_keys) in _MODULE_KEYS.items()
    }
    actions = {
        name: perms.has_any_work_permission(source, keys) for name, keys in _ACTION_KEYS.items()
    }
    return {"modules": modules, "actions": actions}


def _capability_keys(capability: str) -> tuple[str, ...]:
    """Key group backing one named capability.

    ``"<module>:view"`` / ``"<module>:manage"`` for module capabilities, or
    ``"action:<name>"`` for irreducible actions. Returns the same
    ``*_PERMISSION_KEYS`` group the panel already gates on, so capability checks
    are exact parity with the raw group checks they replace.
    """
    module, _, rest = capability.partition(":")
    if module == "action":
        return _ACTION_KEYS[rest]
    view_keys, manage_keys = _MODULE_KEYS[module]
    return manage_keys if rest == "manage" else view_keys


def has_capability(membership, capability: str) -> bool:
    """Whether ``membership`` holds a named capability (subject-level)."""
    return perms.has_any_school_permission(membership, _capability_keys(capability))


def has_any_capability(membership, capabilities) -> bool:
    return any(has_capability(membership, capability) for capability in capabilities)


def permissions_have_capability(permissions: Mapping[str, Any] | None, capability: str) -> bool:
    """Whether a raw work-permission map grants a named capability.

    Dict-level counterpart of :func:`has_capability`, for selectors that receive
    a ``permissions`` mapping rather than a membership. Exact parity: resolves to
    the same ``*_PERMISSION_KEYS`` group the capability backs onto."""
    return perms.has_any_work_permission(permissions, _capability_keys(capability))


def require_any_capability(membership, capabilities, error_message) -> None:
    """Raise ``PermissionDenied`` unless ``membership`` holds one of the
    capabilities. Enforcement layer for the panel gates (migrate)."""
    if not has_any_capability(membership, capabilities):
        raise PermissionDenied(error_message, code="capability_missing")


# The rule behind every instructor-assignment surface: seeing the roster is not
# enough to move somebody on it. It was written out four times, in
# four modules, in two shapes, and a rule spelled four times is a rule that gets
# changed three times.
STUDENT_ASSIGNMENT_CAPABILITIES = ("students:view", "students:manage")


def can_manage_student_assignments(membership) -> bool:
    return all(
        has_capability(membership, capability) for capability in STUDENT_ASSIGNMENT_CAPABILITIES
    )


def can_open_school_wide_documents(membership) -> bool:
    """Register and authority reports are one per centre, so they need the whole school's reach."""
    return (
        has_capability(membership, "students:manage")
        and membership.data_scope == SchoolStaffDataScope.SCHOOL
    )


def permissions_can_manage_student_assignments(permissions) -> bool:
    """Dict-level counterpart, for callers holding a permissions mapping."""
    return all(
        permissions_have_capability(permissions, capability)
        for capability in STUDENT_ASSIGNMENT_CAPABILITIES
    )
