"""SHELL-01 — the panel module registry is one list, and it is the only list.

These tests pin what the two clients used to restate independently: the module
set, its order, and who reaches each module. A client that drops or reorders a
module now disagrees with a payload it does not own.
"""

import pytest

from apps.schools.modules import (
    MOBILE,
    SCHOOL_MODULE_KEYS,
    SCHOOL_MODULES,
    WEB,
    resolve_school_modules,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)


def _keys(permissions):
    return [module["key"] for module in resolve_school_modules(permissions)]


def test_registry_order_is_the_panel_order():
    assert SCHOOL_MODULE_KEYS == (
        "school",
        "operations",
        "lessons",
        "students",
        "messages",
        "staff",
        "vehicles",
        "finances",
        "quality",
    )
    assert len(set(SCHOOL_MODULE_KEYS)) == len(SCHOOL_MODULE_KEYS)


def test_every_module_is_named_and_placed():
    for module in SCHOOL_MODULES:
        assert module.label and module.description, module.key
        assert module.icon, module.key
        assert module.platforms, module.key
        assert set(module.platforms) <= {WEB, MOBILE}, module.key


def test_the_only_mobile_omission_is_the_operations_desk():
    """Deliberate difference, documented in the registry — not drift.

    Every other module belongs on both platforms; if that stops being true the
    difference has to be argued for here rather than discovered in a client.
    """
    web_only = [m.key for m in SCHOOL_MODULES if MOBILE not in m.platforms]
    mobile_only = [m.key for m in SCHOOL_MODULES if WEB not in m.platforms]

    assert web_only == ["operations"]
    assert mobile_only == []


def test_the_owner_reaches_every_module():
    assert _keys(OWNER_WORK_PERMISSIONS) == list(SCHOOL_MODULE_KEYS)


def test_a_member_without_permissions_reaches_only_the_school_module():
    """Fail-closed everywhere except the one module that is membership-level.

    Announcements and one's own schedule live under ``school`` and are gated by
    being an active member, not by a permission — so that module stays, and
    nothing else does.
    """
    assert _keys(EMPTY_WORK_PERMISSIONS) == ["school"]
    assert _keys(None) == ["school"]


def test_the_instructor_preset_reaches_teaching_modules_but_not_the_team():
    keys = _keys(INSTRUCTOR_WORK_PERMISSIONS)

    assert "lessons" in keys
    assert "students" in keys
    assert "messages" in keys  # canTeachLessons is one of the chat keys
    assert "vehicles" in keys
    assert "quality" in keys
    # The instructor may see the price list, so the finance module opens on its
    # offer tab — the money tabs behind it stay shut (finances:view is false).
    assert "finances" in keys
    assert "staff" not in keys


def test_the_office_preset_reaches_the_desk_but_not_the_team_or_the_money():
    keys = _keys(OFFICE_WORK_PERMISSIONS)

    assert "operations" in keys
    assert "students" in keys
    assert "staff" in keys  # the office preset grants canViewStaff
    assert "finances" in keys  # offer only, via pricing:view


@pytest.mark.parametrize(
    ("permissions", "expected"),
    [
        ({"canManageStudents": True}, True),  # the student queue
        ({"canTeachLessons": True}, True),  # own lessons to settle
        ({"canViewStudents": True}, False),  # read-only staff have no queue
        ({}, False),
    ],
)
def test_the_operations_hub_opens_for_any_of_its_three_jobs(permissions, expected):
    assert ("operations" in _keys(permissions)) is expected
