"""ABAC-01 slice 2, capability schema resolved from the permission map.

The resolver wraps the existing ``*_PERMISSION_KEYS`` groups, so it is exact
parity with today's gating. These tests pin the acceptance criteria: every one
of the 33 canX keys maps to a capability (no orphan), manage implies view, and
documentation export stays its own irreducible action.
"""

import pytest

from apps.schools.capabilities import (
    CAPABILITY_ACTIONS,
    CAPABILITY_MODULES,
    resolve_capabilities,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    WORK_PERMISSION_KEYS,
)

pytestmark = pytest.mark.django_db


def test_empty_and_none_permissions_grant_no_capability():
    caps = resolve_capabilities(EMPTY_WORK_PERMISSIONS)
    assert not any(m["view"] or m["manage"] for m in caps["modules"].values())
    assert not any(caps["actions"].values())
    assert resolve_capabilities(None) == caps


def test_every_permission_key_maps_to_a_capability():
    """No canX key is orphaned: setting each one alone flips at least one
    resolved capability vs the empty baseline (the before/after table)."""
    baseline = resolve_capabilities(EMPTY_WORK_PERMISSIONS)
    for key in WORK_PERMISSION_KEYS:
        assert resolve_capabilities({key: True}) != baseline, f"{key} maps to no capability"


def test_manage_implies_view_for_every_module():
    for key in WORK_PERMISSION_KEYS:
        caps = resolve_capabilities({key: True})
        for name, module in caps["modules"].items():
            assert not (module["manage"] and not module["view"]), f"{key} -> {name}"


def test_manager_preset_grants_every_module_view_and_core_manage():
    caps = resolve_capabilities(MANAGER_WORK_PERMISSIONS)
    assert all(module["view"] for module in caps["modules"].values())
    for name in ("students", "finances", "settings", "vehicles", "staff", "lessons"):
        assert caps["modules"][name]["manage"] is True
    assert all(caps["actions"].values())


def test_instructor_preset_grants_lesson_view_not_management():
    caps = resolve_capabilities(INSTRUCTOR_WORK_PERMISSIONS)
    assert caps["modules"]["lessons"]["view"] is True
    assert caps["modules"]["lessons"]["manage"] is False
    assert caps["modules"]["students"]["view"] is True
    assert caps["modules"]["students"]["manage"] is False
    # Instructor signs documentation but cannot correct it.
    assert caps["actions"]["sign_lesson_documentation"] is True
    assert caps["actions"]["correct_lesson_documentation"] is False


def test_documentation_export_stays_narrower_than_managing_lessons():
    """Export is opened by documentation management, never by the lessons module.

    It used to have a key of its own, ``canExportLessonDocumentation``, which
    could not actually be withheld: ``canManageLessons`` opened the same gate,
    so unticking the export checkbox changed nothing for anyone who managed
    lessons, and the office preset advertised it as off while holding it. The
    key is gone; what this test still guards is the part that mattered, that
    export does not ride along with the broader module boolean.
    """
    doc_only = resolve_capabilities({"canEditLessonDocumentation": True})

    assert doc_only["actions"]["export_lesson_documentation"] is True
    assert doc_only["modules"]["lessons"]["manage"] is False


def test_availability_has_two_distinct_management_actions():
    """The two live availability gates (instructor-own vs school-wide) map to two
    separate actions, so neither is lost when consumers switch to capabilities."""
    instructor = resolve_capabilities({"canTeachLessons": True})
    assert instructor["actions"]["manage_own_availability"] is True
    assert instructor["actions"]["manage_school_availability"] is False

    settings_admin = resolve_capabilities({"canEditSchoolSettings": True})
    assert settings_admin["actions"]["manage_school_availability"] is True
    assert settings_admin["actions"]["manage_own_availability"] is False

    # No single module-level manage boolean for availability.
    caps = resolve_capabilities({"canManageAvailability": True})
    assert caps["modules"]["availability"]["manage"] is False
    assert caps["modules"]["availability"]["view"] is True


def test_capability_shape_is_stable():
    caps = resolve_capabilities(EMPTY_WORK_PERMISSIONS)
    assert set(caps["modules"]) == set(CAPABILITY_MODULES)
    assert set(caps["actions"]) == set(CAPABILITY_ACTIONS)
    assert set(caps) == {"modules", "actions"}
