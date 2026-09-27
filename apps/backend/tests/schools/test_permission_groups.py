"""The panel's permission groups, pairs and implications are declarations,
and these tests keep them in step with the gates they describe.
"""

import pytest

from apps.schools import permission_key_sets as keys, permissions as perms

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
    """The invariant the three-state control rests on:
    every edit key sits in its own view group.
    """
    view_gate_by_pair = {
        "lessons": keys.LESSON_VIEW_PERMISSION_KEYS,
        "lesson_documentation": keys.LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS,
        "teaching_notes": keys.LESSON_TEACHING_NOTE_VIEW_PERMISSION_KEYS,
        "students": keys.STUDENT_VIEW_PERMISSION_KEYS,
        "exams": keys.EXAM_VIEW_PERMISSION_KEYS,
        "documents": keys.DOCUMENT_VIEW_PERMISSION_KEYS,
        "staff": keys.STAFF_VIEW_PERMISSION_KEYS,
        "vehicles": keys.VEHICLE_VIEW_PERMISSION_KEYS,
        "pricing": keys.PRICING_VIEW_PERMISSION_KEYS,
        "reviews": keys.REVIEW_VIEW_PERMISSION_KEYS,
        "finances": keys.FINANCE_VIEW_PERMISSION_KEYS,
        "settings": keys.SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS,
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
    """An implication is shown only when it crosses a group boundary;
    within a group, its own controls already show it.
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


# Frozen on purpose: a key added to a gate group gets everything the group opens,
# so changing this dict is allowed, changing it without noticing is not.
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
        name: tuple(getattr(keys, name))
        for name in dir(keys)
        if name.endswith("_PERMISSION_KEYS") and not name.startswith("_")
    }
    assert actual == _GATE_GROUPS
