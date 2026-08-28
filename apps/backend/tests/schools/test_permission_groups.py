"""The panel's grouping of permissions, and the invariants it depends on.

The groups, the pairs and the implications are declarations, and a declaration
that drifts from the gates it describes is worse than no declaration: it makes
the screen confidently wrong. These tests are what keeps the three in step.
"""

import pytest

from apps.schools import permissions as perms

pytestmark = pytest.mark.django_db


def test_every_permission_key_belongs_to_exactly_one_group():
    """A master checkbox that misses a key, or counts one twice, lies."""
    placed = []
    for group in perms.WORK_PERMISSION_GROUPS:
        for pair_name in group["pairs"]:
            placed.extend(perms.WORK_PERMISSION_PAIRS[pair_name])
        placed.extend(group["flags"])

    assert sorted(placed) == sorted(perms.WORK_PERMISSION_KEYS)
    assert len(placed) == len(set(placed))


def test_every_pair_names_two_known_keys_in_view_then_manage_order():
    for pair_name, (view_key, manage_key) in perms.WORK_PERMISSION_PAIRS.items():
        assert view_key in perms.WORK_PERMISSION_KEYS, pair_name
        assert manage_key in perms.WORK_PERMISSION_KEYS, pair_name
        assert pair_name in perms.WORK_PERMISSION_PAIR_LABELS


def test_every_manage_key_opens_its_own_view_gate():
    """The invariant the three-state control rests on.

    Two of these pairs failed this before the pair control existed:
    ``canEditLessonDocumentation`` was absent from the documentation view group
    and ``canEditTeachingNotes`` from the teaching-note one, so the holder had
    write access to a document they could not open.
    """
    view_gate_by_pair = {
        "lessons": perms.LESSON_VIEW_PERMISSION_KEYS,
        "lesson_documentation": perms.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
        "teaching_notes": perms.LESSON_TEACHING_NOTE_VIEW_PERMISSION_KEYS,
        "students": perms.STUDENT_VIEW_PERMISSION_KEYS,
        "exams": perms.EXAM_VIEW_PERMISSION_KEYS,
        "documents": perms.DOCUMENT_VIEW_PERMISSION_KEYS,
        "staff": perms.STAFF_VIEW_PERMISSION_KEYS,
        "vehicles": perms.VEHICLE_VIEW_PERMISSION_KEYS,
        "pricing": perms.PRICING_VIEW_PERMISSION_KEYS,
        "reviews": perms.REVIEW_VIEW_PERMISSION_KEYS,
        "finances": perms.FINANCE_VIEW_PERMISSION_KEYS,
        "settings": perms.SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS,
    }
    assert sorted(view_gate_by_pair) == sorted(perms.WORK_PERMISSION_PAIRS)

    for pair_name, view_gate in view_gate_by_pair.items():
        _, manage_key = perms.WORK_PERMISSION_PAIRS[pair_name]
        assert manage_key in view_gate, pair_name


def test_normalising_closes_every_pair():
    for view_key, manage_key in perms.WORK_PERMISSION_PAIRS.values():
        resolved = perms.normalize_work_permissions({manage_key: True})
        assert resolved[view_key] is True, manage_key
        assert resolved[manage_key] is True


def test_normalising_does_not_invent_management_from_a_view_key():
    for view_key, manage_key in perms.WORK_PERMISSION_PAIRS.values():
        resolved = perms.normalize_work_permissions({view_key: True})
        assert resolved[manage_key] is False, view_key


def test_declared_implications_name_a_real_key_and_a_real_group():
    group_keys = {group["key"] for group in perms.WORK_PERMISSION_GROUPS}
    for entry in perms.WORK_PERMISSION_IMPLICATIONS:
        assert entry["when"] in perms.WORK_PERMISSION_KEYS, entry
        assert entry["group"] in group_keys, entry
        assert entry["label"].strip()


def test_a_declared_implication_reaches_outside_the_group_that_grants_it():
    """An implication is worth showing only when it crosses a group boundary.

    Access a group grants to itself is already visible in that group's own
    controls; repeating it would be noise, and hiding a cross-group grant is
    exactly the silence this whole change removes.
    """
    group_of_key = {}
    for group in perms.WORK_PERMISSION_GROUPS:
        for pair_name in group["pairs"]:
            for key in perms.WORK_PERMISSION_PAIRS[pair_name]:
                group_of_key[key] = group["key"]
        for key in group["flags"]:
            group_of_key[key] = group["key"]

    for entry in perms.WORK_PERMISSION_IMPLICATIONS:
        assert group_of_key[entry["when"]] != entry["group"], entry


def test_implications_resolve_against_a_permission_map():
    none_held = perms.resolve_work_permission_implications({})
    assert none_held == []

    teaching = perms.resolve_work_permission_implications({"canTeachLessons": True})
    assert {entry["group"] for entry in teaching} == {"lesson_documentation", "students"}
    assert all(entry["via"] == "Prowadzenie zajęć" for entry in teaching)


# Frozen on purpose. Adding a key to a gate group hands that key everything the
# group opens, which is how a checkbox quietly stops meaning what it says (the
# office preset used to declare three documentation permissions False while
# holding all three, because canManageLessons sat in their groups). Changing
# this dict is allowed; changing it without noticing is not.
_GATE_GROUPS = {
    "AVAILABILITY_VIEW_PERMISSION_KEYS": (
        "canTeachLessons",
        "canManageAvailability",
        "canViewSchoolSettings",
        "canEditSchoolSettings",
    ),
    "CHAT_PERMISSION_KEYS": ("canManageStudents", "canTeachLessons"),
    "DOCUMENT_MANAGE_PERMISSION_KEYS": ("canManageDocuments",),
    "DOCUMENT_VIEW_PERMISSION_KEYS": ("canViewDocuments", "canManageDocuments"),
    "EXAM_MANAGE_PERMISSION_KEYS": ("canManageExams",),
    "EXAM_VIEW_PERMISSION_KEYS": ("canViewExams", "canManageExams"),
    "FINANCE_VIEW_PERMISSION_KEYS": ("canViewFinances", "canManageFinances"),
    "INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS": (
        "canTeachLessons",
        "canManageAvailability",
    ),
    "LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS": (
        "canEditLessonDocumentation",
        "canManageLessons",
    ),
    "LESSON_DOCUMENTATION_SIGN_PERMISSION_KEYS": (
        "canSignLessonDocumentation",
        "canManageLessons",
        "canTeachLessons",
    ),
    "LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS": (
        "canViewLessonDocumentation",
        "canEditLessonDocumentation",
        "canManageLessons",
        "canTeachLessons",
    ),
    "LESSON_MANAGE_PERMISSION_KEYS": ("canManageLessons",),
    "LESSON_TEACHING_NOTE_EDIT_PERMISSION_KEYS": (
        "canEditTeachingNotes",
        "canManageLessons",
        "canTeachLessons",
    ),
    "LESSON_TEACHING_NOTE_VIEW_PERMISSION_KEYS": (
        "canViewTeachingNotes",
        "canEditTeachingNotes",
        "canManageLessons",
        "canTeachLessons",
    ),
    "LESSON_VIEW_PERMISSION_KEYS": (
        "canTeachLessons",
        "canViewLessons",
        "canManageLessons",
    ),
    "PRICING_MANAGE_PERMISSION_KEYS": ("canManagePricing",),
    "PRICING_VIEW_PERMISSION_KEYS": ("canViewPricing", "canManagePricing"),
    "REVIEW_VIEW_PERMISSION_KEYS": ("canViewReviews", "canManageReviews"),
    "SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS": (
        "canManageAvailability",
        "canEditSchoolSettings",
    ),
    "SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS": (
        "canViewSchoolSettings",
        "canEditSchoolSettings",
    ),
    "STAFF_MANAGE_PERMISSION_KEYS": ("canManageStaff", "canManageStaffPermissions"),
    "STAFF_VIEW_PERMISSION_KEYS": (
        "canViewStaff",
        "canManageStaff",
        "canManageStaffPermissions",
    ),
    "STUDENT_MANAGE_PERMISSION_KEYS": ("canManageStudents",),
    "STUDENT_VIEW_PERMISSION_KEYS": ("canViewStudents", "canManageStudents"),
    "VEHICLE_MANAGE_PERMISSION_KEYS": ("canManageVehicles",),
    "VEHICLE_VIEW_PERMISSION_KEYS": ("canViewVehicles", "canManageVehicles"),
}


def test_gate_groups_match_the_frozen_snapshot():
    actual = {
        name: tuple(getattr(perms, name))
        for name in dir(perms)
        if name.endswith("_PERMISSION_KEYS") and not name.startswith("_")
        # The flat list of every key, not a gate.
        and name != "WORK_PERMISSION_KEYS"
    }
    assert actual == _GATE_GROUPS
