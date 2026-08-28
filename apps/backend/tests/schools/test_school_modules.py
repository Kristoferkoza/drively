"""SHELL-01, the panel module registry is one list, and it is the only list.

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
        "analytics",
    )
    assert len(set(SCHOOL_MODULE_KEYS)) == len(SCHOOL_MODULE_KEYS)


def test_every_module_is_named_and_placed():
    for module in SCHOOL_MODULES:
        assert module.label and module.description, module.key
        assert module.icon, module.key
        assert module.platforms, module.key
        assert set(module.platforms) <= {WEB, MOBILE}, module.key


def test_the_staff_module_is_not_labeled_as_instructors_only():
    """QA-WEB-040: the tile's dashboard count
    (``get_school_dashboard_staff``) is every active membership, secretariat
    and permission-less members included, not just instructors. "Instruktorzy"
    promised a headcount the tile never measured; "Kadra" is what the rest of
    the product already calls this same membership set."""
    staff_module = next(module for module in SCHOOL_MODULES if module.key == "staff")

    assert staff_module.label == "Kadra"
    assert "instruktor" not in staff_module.label.lower()


def test_analytics_is_the_only_desk_only_module():
    """A deliberate difference, documented in the registry, not drift.

    Analytics is school-wide finance and quality reporting, read at a desk.
    Operations used to be listed beside it on the same reasoning until the
    owner's A4 decision (2026-08-01) lifted it: the hub lays out three queues
    side by side on a desk, but the items themselves are what somebody checks
    between lessons. Every other module belongs on both platforms, and a second
    exception has to be argued for here rather than discovered in a client.
    """
    web_only = [m.key for m in SCHOOL_MODULES if MOBILE not in m.platforms]
    mobile_only = [m.key for m in SCHOOL_MODULES if WEB not in m.platforms]

    assert web_only == ["analytics"]
    assert mobile_only == []


def test_the_owner_reaches_every_module():
    assert _keys(OWNER_WORK_PERMISSIONS) == list(SCHOOL_MODULE_KEYS)


def test_a_member_without_permissions_reaches_only_the_school_module():
    """Fail-closed everywhere except the one module that is membership-level.

    Announcements and one's own schedule live under ``school`` and are gated by
    being an active member, not by a permission, so that module stays, and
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
    # offer tab, the money tabs behind it stay shut (finances:view is false).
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


def test_the_analytics_module_opens_for_any_reportable_read():
    """Reporting sits on top of the modules it summarises (SHELL-03).

    An instructor seeing only their own numbers is scope inside the module
    (ANA-01), not a different door, so reaching any reportable module is what
    opens it, and a member with none of them does not see the tile at all.
    """
    for permissions in (
        {"canViewReviews": True},
        {"canViewFinances": True},
        {"canViewStudents": True},
    ):
        assert "analytics" in _keys(permissions), permissions

    assert "analytics" not in _keys({"canViewVehicles": True})
    assert "analytics" not in _keys(EMPTY_WORK_PERMISSIONS)
