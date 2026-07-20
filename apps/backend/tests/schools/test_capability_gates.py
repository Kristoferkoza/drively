"""ABAC-01 slice 3 (migrate) — panel gates enforce capabilities, exact parity.

The gates in ``api/memberships.py`` (and the reviews/settings/exams gates that
share the helper) now check named capabilities instead of raw permission-key
groups. This locks each capability to the exact group it replaced, so the
migration widens or narrows no gate.
"""

import pytest

from apps.schools import permissions as perms
from apps.schools.capabilities import _capability_keys, has_capability
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)

# Capability the panel gate now enforces -> the permission-key group it replaced.
# Mirrors api/memberships.py + api/{exams,reviews,settings}.py.
_GATE_PARITY = {
    "staff:view": perms.STAFF_VIEW_PERMISSION_KEYS,
    "staff:manage": perms.STAFF_MANAGE_PERMISSION_KEYS,
    "vehicles:view": perms.VEHICLE_VIEW_PERMISSION_KEYS,
    "vehicles:manage": perms.VEHICLE_MANAGE_PERMISSION_KEYS,
    "pricing:view": perms.PRICING_VIEW_PERMISSION_KEYS,
    "pricing:manage": perms.PRICING_MANAGE_PERMISSION_KEYS,
    "finances:view": perms.FINANCE_VIEW_PERMISSION_KEYS,
    "finances:manage": ("canManageFinances",),
    "students:view": perms.STUDENT_VIEW_PERMISSION_KEYS,
    "students:manage": perms.STUDENT_MANAGE_PERMISSION_KEYS,
    "documents:view": perms.DOCUMENT_VIEW_PERMISSION_KEYS,
    "documents:manage": perms.DOCUMENT_MANAGE_PERMISSION_KEYS,
    "exams:view": perms.EXAM_VIEW_PERMISSION_KEYS,
    "exams:manage": perms.EXAM_MANAGE_PERMISSION_KEYS,
    "lessons:view": perms.LESSON_VIEW_PERMISSION_KEYS,
    "lessons:manage": perms.LESSON_MANAGE_PERMISSION_KEYS,
    "reviews:view": perms.REVIEW_VIEW_PERMISSION_KEYS,
    "settings:view": perms.SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS,
    "settings:manage": ("canEditSchoolSettings",),
    "announcements:manage": ("canManageAnnouncements",),
    "availability:view": perms.AVAILABILITY_VIEW_PERMISSION_KEYS,
    "chat:view": perms.CHAT_PERMISSION_KEYS,
    "action:view_lesson_documentation": perms.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
    "action:manage_own_availability": perms.INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS,
    "action:manage_school_availability": perms.SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS,
}


class _Membership:
    def __init__(self, permissions):
        self.permissions = permissions


def test_gate_capabilities_resolve_to_original_permission_groups():
    """Each gate capability backs onto exactly the permission-key group it
    replaced — no widening, no narrowing."""
    for capability, expected_keys in _GATE_PARITY.items():
        assert set(_capability_keys(capability)) == set(expected_keys), capability


@pytest.mark.parametrize(
    "preset",
    [EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS],
)
def test_has_capability_matches_group_check_for_every_gate(preset):
    """Runtime parity: for real presets, the capability check agrees with the
    original group check on every gate."""
    membership = _Membership(preset)
    for capability, group in _GATE_PARITY.items():
        assert has_capability(membership, capability) == perms.has_any_school_permission(
            membership, group
        ), capability
