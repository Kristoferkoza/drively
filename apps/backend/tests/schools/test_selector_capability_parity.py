"""Dashboard and operations-inbox selectors gate on named capabilities, each pinned to the key
group it replaced, so a wrong but valid capability name cannot slip through.
"""

import pytest

from apps.schools import permission_key_sets as keys, permissions as perms
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.selectors.dashboard.finances import get_school_dashboard_finances
from apps.schools.selectors.dashboard.lessons import can_view_dashboard_lessons
from apps.schools.selectors.dashboard.pricing import get_school_dashboard_pricing
from apps.schools.selectors.dashboard.reviews import (
    empty_school_dashboard_reviews,
    get_school_dashboard_reviews,
)
from apps.schools.selectors.dashboard.staff import get_school_dashboard_staff
from apps.schools.selectors.dashboard.students import get_school_dashboard_students
from apps.schools.selectors.dashboard.vehicles import get_school_dashboard_vehicles
from apps.schools.selectors.operations_inbox_expiries import (
    _has_exam_permission,
    _has_vehicle_permission,
)
from apps.schools.selectors.operations_inbox_lessons import (
    _has_documentation_permission,
    _has_instructor_proposal_permission,
    _has_school_lesson_permission,
)

_PRESETS = [EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS]


class _Membership:
    def __init__(self, permissions):
        self.permissions = permissions


# operations-inbox helper (takes a membership) -> the raw group it must still match.
# _has_instructor_proposal_permission is a composite (students:view AND :manage),
# checked separately below.
_INBOX_GATE_PARITY = {
    _has_documentation_permission: keys.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
    _has_school_lesson_permission: keys.LESSON_VIEW_PERMISSION_KEYS,
    _has_exam_permission: keys.EXAM_VIEW_PERMISSION_KEYS,
    _has_vehicle_permission: keys.VEHICLE_VIEW_PERMISSION_KEYS,
}


@pytest.mark.parametrize("preset", _PRESETS)
def test_inbox_gate_predicates_match_original_groups(preset):
    membership = _Membership(preset)
    for predicate, group in _INBOX_GATE_PARITY.items():
        assert predicate(membership) == perms.has_any_work_permission(
            preset, group
        ), predicate.__name__


@pytest.mark.parametrize("preset", _PRESETS)
def test_instructor_proposal_gate_matches_students_view_and_manage(preset):
    membership = _Membership(preset)
    expected = perms.has_any_work_permission(
        preset, keys.STUDENT_VIEW_PERMISSION_KEYS
    ) and perms.has_any_work_permission(preset, keys.STUDENT_MANAGE_PERMISSION_KEYS)
    assert _has_instructor_proposal_permission(membership) == expected


@pytest.mark.parametrize("preset", _PRESETS)
def test_dashboard_lessons_view_gate_matches_original_group(preset):
    assert can_view_dashboard_lessons(preset) == perms.has_any_work_permission(
        preset, keys.LESSON_VIEW_PERMISSION_KEYS
    )


def test_dict_dashboard_selectors_gate_closed_without_capability():
    """No capability returns the empty payload before any database access, so a capability keyed to
    the wrong module would open the gate and hit the ``None`` school.
    """
    empty = EMPTY_WORK_PERMISSIONS
    assert all(row["revenue"] == 0 for row in get_school_dashboard_finances(None, empty))
    assert get_school_dashboard_pricing(None, empty)["totalOffersCount"] == 0
    assert get_school_dashboard_reviews(None, empty) == empty_school_dashboard_reviews()
    assert get_school_dashboard_vehicles(None, empty)["allCount"] == 0
    assert get_school_dashboard_staff(None, empty)["totalCount"] == 0
    assert get_school_dashboard_students(_Membership(empty))["activeStudents"] == 0
