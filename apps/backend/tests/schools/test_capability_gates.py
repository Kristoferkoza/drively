"""ABAC-01 slice 3 (migrate), panel gates enforce capabilities, exact parity.

The gates in ``api/memberships.py`` (and the reviews/settings/exams gates that
share the helper) now check named capabilities instead of raw permission-key
groups. This locks each capability to the exact group it replaced, so the
migration widens or narrows no gate.
"""

import pytest

from apps.schools import permission_key_sets as keys, permissions as perms
from apps.schools.capabilities import _capability_keys, has_capability
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)

# Capability the panel gate now enforces -> the permission-key group it replaced.
# Mirrors api/memberships.py + api/{exams,reviews,settings}.py.
_GATE_PARITY = {
    "staff:view": keys.STAFF_VIEW_PERMISSION_KEYS,
    "staff:manage": keys.STAFF_MANAGE_PERMISSION_KEYS,
    "vehicles:view": keys.VEHICLE_VIEW_PERMISSION_KEYS,
    "vehicles:manage": keys.VEHICLE_MANAGE_PERMISSION_KEYS,
    "pricing:view": keys.PRICING_VIEW_PERMISSION_KEYS,
    "pricing:manage": keys.PRICING_MANAGE_PERMISSION_KEYS,
    "finances:view": keys.FINANCE_VIEW_PERMISSION_KEYS,
    "finances:manage": ("canManageFinances",),
    "students:view": keys.STUDENT_VIEW_PERMISSION_KEYS,
    "students:manage": keys.STUDENT_MANAGE_PERMISSION_KEYS,
    "documents:view": keys.DOCUMENT_VIEW_PERMISSION_KEYS,
    "documents:manage": keys.DOCUMENT_MANAGE_PERMISSION_KEYS,
    "exams:view": keys.EXAM_VIEW_PERMISSION_KEYS,
    "exams:manage": keys.EXAM_MANAGE_PERMISSION_KEYS,
    "lessons:view": keys.LESSON_VIEW_PERMISSION_KEYS,
    "lessons:manage": keys.LESSON_MANAGE_PERMISSION_KEYS,
    "reviews:view": keys.REVIEW_VIEW_PERMISSION_KEYS,
    "settings:view": keys.SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS,
    "settings:manage": ("canEditSchoolSettings",),
    "announcements:manage": ("canManageAnnouncements",),
    "availability:view": keys.AVAILABILITY_VIEW_PERMISSION_KEYS,
    "chat:view": keys.CHAT_PERMISSION_KEYS,
    "action:view_lesson_documentation": keys.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
    "action:manage_own_availability": keys.INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS,
    "action:manage_school_availability": keys.SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS,
}


class _Membership:
    def __init__(self, permissions):
        self.permissions = permissions


def test_gate_capabilities_resolve_to_original_permission_groups():
    """Each gate capability backs onto exactly the permission-key group it
    replaced, no widening, no narrowing."""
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
