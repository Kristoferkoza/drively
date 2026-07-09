from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    WORK_PERMISSION_KEYS,
)

# The set of permissions a freshly approved instructor receives. This is mirrored
# in the frontend preset (src/lib/work-permissions/presets.ts) — the matching
# frontend test pins the same set, so the two repos cannot drift silently.
INSTRUCTOR_ENABLED_PERMISSIONS = {
    "canTeachLessons",
    "canViewLessons",
    "canViewLessonDocumentation",
    "canSignLessonDocumentation",
    "canViewTeachingNotes",
    "canEditTeachingNotes",
    "canViewStudents",
    "canViewExams",
    "canViewDocuments",
    "canViewVehicles",
    "canViewPricing",
    "canViewReviews",
    "canViewSchoolSettings",
}


def test_instructor_preset_enables_expected_permissions():
    enabled = {key for key, value in INSTRUCTOR_WORK_PERMISSIONS.items() if value}
    assert enabled == INSTRUCTOR_ENABLED_PERMISSIONS


def test_presets_cover_every_known_permission_key():
    assert set(INSTRUCTOR_WORK_PERMISSIONS) == set(WORK_PERMISSION_KEYS)
    assert set(MANAGER_WORK_PERMISSIONS) == set(WORK_PERMISSION_KEYS)


def test_manager_preset_enables_every_permission():
    assert all(MANAGER_WORK_PERMISSIONS.values())
