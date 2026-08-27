from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
    WORK_PERMISSION_KEYS,
    WORK_PERMISSION_PRESET_LABELS,
    WORK_PERMISSION_PRESETS,
    resolve_role_attributes,
)

# The set of permissions a freshly approved instructor receives. This is mirrored
# in the frontend preset (src/lib/work-permissions/presets.ts), the matching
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


OFFICE_ENABLED_PERMISSIONS = {
    "canViewLessons",
    "canManageLessons",
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canViewStudents",
    "canManageStudents",
    "canViewDocuments",
    "canManageDocuments",
    "canViewExams",
    "canManageExams",
    "canViewStaff",
    "canViewVehicles",
    "canManageAnnouncements",
    "canViewPricing",
    "canViewReviews",
    "canViewSchoolSettings",
}


def test_office_preset_enables_expected_permissions():
    enabled = {key for key, value in OFFICE_WORK_PERMISSIONS.items() if value}
    assert enabled == OFFICE_ENABLED_PERMISSIONS


def test_office_preset_stops_at_the_money_and_at_staff_administration():
    """Least-privilege is the whole point of having a third preset.

    A secretary who can grant permissions can grant themselves finances, so
    both are withheld, the front desk runs the day, it does not run the books.
    """
    for withheld in (
        "canViewFinances",
        "canManageFinances",
        "canManageStaff",
        "canManageStaffPermissions",
        "canEditSchoolSettings",
        "canTeachLessons",
        "canSignCompletionCertificate",
        "canManageSchoolOperations",
    ):
        assert OFFICE_WORK_PERMISSIONS[withheld] is False, withheld


def test_office_preset_reads_as_office_but_not_as_manager():
    attributes = resolve_role_attributes(OFFICE_WORK_PERMISSIONS)

    assert attributes["is_office"] is True
    assert attributes["is_manager"] is False
    assert attributes["is_owner"] is False
    assert attributes["is_instructor"] is False


def test_presets_cover_every_known_permission_key():
    for preset in WORK_PERMISSION_PRESETS.values():
        assert set(preset) == set(WORK_PERMISSION_KEYS)


def test_owner_preset_enables_every_permission_explicitly():
    """Spelled out, not generated.

    ``dict.fromkeys(WORK_PERMISSION_KEYS, True)`` silently handed the owner
    every key added later; now a new capability has to be listed on purpose.
    This test fails when a key is added without that decision being made.
    """
    assert all(OWNER_WORK_PERMISSIONS.values())


def test_every_preset_has_a_polish_label():
    assert set(WORK_PERMISSION_PRESET_LABELS) == set(WORK_PERMISSION_PRESETS)
    assert all(WORK_PERMISSION_PRESET_LABELS.values())
