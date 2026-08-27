"""School work permission definitions and helpers.

This module is the single backend source of truth for work-panel permission keys,
default permission sets, and access checks used by school APIs.
"""

from collections.abc import Iterable, Mapping
from typing import Any

WORK_PERMISSION_LABELS = {
    "canTeachLessons": "Prowadzenie zajęć",
    "canViewLessons": "Podgląd zajęć",
    "canManageLessons": "Zarządzanie zajęciami",
    "canViewLessonDocumentation": "Podgląd dokumentacji lekcji",
    "canEditLessonDocumentation": "Edycja dokumentacji lekcji",
    "canSignLessonDocumentation": "Podpisywanie dokumentacji lekcji",
    "canViewTeachingNotes": "Podgląd notatek instruktorskich",
    "canEditTeachingNotes": "Edycja notatek instruktorskich",
    "canExportLessonDocumentation": "Eksport dokumentacji lekcji",
    "canViewLessonDocumentationAuditLog": "Historia zmian dokumentacji lekcji",
    "canCorrectLessonDocumentation": "Korekty dokumentacji lekcji",
    "canManageAvailability": "Dostępność kadry",
    "canViewStudents": "Kursanci",
    "canManageStudents": "Edycja kursantów",
    "canViewExams": "Egzaminy kursantów",
    "canManageExams": "Edycja egzaminów kursantów",
    "canViewDocuments": "Dokumenty kursantów",
    "canManageDocuments": "Edycja dokumentów kursantów",
    "canViewStaff": "Kadra",
    "canManageStaff": "Edycja kadry",
    "canManageStaffPermissions": "Uprawnienia kadry",
    "canViewVehicles": "Pojazdy",
    "canManageVehicles": "Zarządzanie pojazdami",
    "canManageAnnouncements": "Zarządzanie ogłoszeniami",
    "canViewPricing": "Cennik",
    "canManagePricing": "Edycja cennika",
    "canManageCourseCatalog": "Katalog kursów",
    "canViewReviews": "Opinie i zdawalność",
    "canManageReviews": "Zarządzanie opiniami",
    "canViewFinances": "Finanse",
    "canManageFinances": "Zarządzanie finansami",
    "canViewSchoolSettings": "Podgląd ustawień szkoły",
    "canEditSchoolSettings": "Ustawienia szkoły",
    # QA-SEC-003: statutory / whole-school-operations authorization. Deliberately
    # not tied to `is_manager`, which stays a purely visual role badge (see
    # `resolve_role_attributes` below) - these two are the only gates for the
    # actions that used to read that badge as if it were a permission.
    "canSignCompletionCertificate": "Podpisywanie zaświadczeń o ukończeniu szkolenia",
    "canManageSchoolOperations": "Zarządzanie działalnością szkoły",
}

WORK_PERMISSION_KEYS = tuple(WORK_PERMISSION_LABELS.keys())

EMPTY_WORK_PERMISSIONS = dict.fromkeys(WORK_PERMISSION_KEYS, False)

INSTRUCTOR_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    "canTeachLessons": True,
    "canViewLessons": True,
    "canViewLessonDocumentation": True,
    "canSignLessonDocumentation": True,
    "canViewTeachingNotes": True,
    "canEditTeachingNotes": True,
    "canViewStudents": True,
    "canViewExams": True,
    "canViewDocuments": True,
    "canViewVehicles": True,
    "canViewPricing": True,
    "canViewReviews": True,
    "canViewSchoolSettings": True,
}
# NOTE: this preset is mirrored in the frontend
# (src/lib/work-permissions/presets.ts). Keep the two in sync, the parity test
# tests/schools/test_work_permission_presets.py pins the enabled keys here.

OFFICE_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    # The front desk runs the day: enrolments, paperwork, exam bookings and the
    # timetable. It deliberately stops at the money and at staff administration
    # , a secretary who can grant permissions can grant themselves finances.
    "canViewLessons": True,
    "canManageLessons": True,
    "canViewLessonDocumentation": True,
    "canEditLessonDocumentation": True,
    "canViewStudents": True,
    "canManageStudents": True,
    "canViewDocuments": True,
    "canManageDocuments": True,
    "canViewExams": True,
    "canManageExams": True,
    "canViewStaff": True,
    "canViewVehicles": True,
    "canManageAnnouncements": True,
    "canViewPricing": True,
    "canViewReviews": True,
    "canViewSchoolSettings": True,
}

# Spelled out rather than ``dict.fromkeys(WORK_PERMISSION_KEYS, True)``.
# The generated form quietly handed the owner every key added afterwards,
# which is the opposite of "the owner is not an automatic superuser", a new
# capability now has to be granted here on purpose (ABAC-05).
OWNER_WORK_PERMISSIONS = {
    **EMPTY_WORK_PERMISSIONS,
    **dict.fromkeys(
        (
            "canTeachLessons",
            "canViewLessons",
            "canManageLessons",
            "canViewLessonDocumentation",
            "canEditLessonDocumentation",
            "canSignLessonDocumentation",
            "canViewTeachingNotes",
            "canEditTeachingNotes",
            "canExportLessonDocumentation",
            "canViewLessonDocumentationAuditLog",
            "canCorrectLessonDocumentation",
            "canManageAvailability",
            "canViewStudents",
            "canManageStudents",
            "canViewDocuments",
            "canManageDocuments",
            "canViewExams",
            "canManageExams",
            "canViewStaff",
            "canManageStaff",
            "canManageStaffPermissions",
            "canViewVehicles",
            "canManageVehicles",
            "canManageAnnouncements",
            "canViewPricing",
            "canManagePricing",
            "canManageCourseCatalog",
            "canViewReviews",
            "canManageReviews",
            "canViewFinances",
            "canManageFinances",
            "canViewSchoolSettings",
            "canEditSchoolSettings",
            "canSignCompletionCertificate",
            "canManageSchoolOperations",
        ),
        True,
    ),
}

# Kept as the name the codebase already uses for full access.
MANAGER_WORK_PERMISSIONS = OWNER_WORK_PERMISSIONS

# Presets are application-layer sugar: applying one writes permissions, and
# those stay editable key by key afterwards. A preset is never stored as a
# "role", nothing reads back which preset was used, because the permissions
# are the truth (ABAC-05).
WORK_PERMISSION_PRESETS = {
    "OWNER": OWNER_WORK_PERMISSIONS,
    "OFFICE": OFFICE_WORK_PERMISSIONS,
    "INSTRUCTOR": INSTRUCTOR_WORK_PERMISSIONS,
}

WORK_PERMISSION_PRESET_LABELS = {
    "OWNER": "Pełny dostęp",
    "OFFICE": "Sekretariat",
    "INSTRUCTOR": "Instruktor",
}

LESSON_VIEW_PERMISSION_KEYS = (
    "canTeachLessons",
    "canViewLessons",
    "canManageLessons",
)
LESSON_MANAGE_PERMISSION_KEYS = ("canManageLessons",)
LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS = (
    "canViewLessonDocumentation",
    "canManageLessons",
    "canTeachLessons",
)
LESSON_DOCUMENTATION_EDIT_PERMISSION_KEYS = (
    "canEditLessonDocumentation",
    "canManageLessons",
)
LESSON_DOCUMENTATION_SIGN_PERMISSION_KEYS = (
    "canSignLessonDocumentation",
    "canManageLessons",
    "canTeachLessons",
)
LESSON_TEACHING_NOTE_VIEW_PERMISSION_KEYS = (
    "canViewTeachingNotes",
    "canManageLessons",
    "canTeachLessons",
)
LESSON_TEACHING_NOTE_EDIT_PERMISSION_KEYS = (
    "canEditTeachingNotes",
    "canManageLessons",
    "canTeachLessons",
)
LESSON_DOCUMENTATION_EXPORT_PERMISSION_KEYS = (
    "canExportLessonDocumentation",
    "canManageLessons",
)
LESSON_DOCUMENTATION_AUDIT_PERMISSION_KEYS = (
    "canViewLessonDocumentationAuditLog",
    "canManageLessons",
)
LESSON_DOCUMENTATION_CORRECTION_PERMISSION_KEYS = (
    "canCorrectLessonDocumentation",
    "canManageLessons",
)
STUDENT_VIEW_PERMISSION_KEYS = ("canViewStudents", "canManageStudents")
STUDENT_MANAGE_PERMISSION_KEYS = ("canManageStudents",)
CHAT_PERMISSION_KEYS = ("canManageStudents", "canTeachLessons")
# L26-ABAC-07: reading a student's documents needs a document permission.
# `canViewStudents` is a read-only list permission and used to sit here, so a
# hand-composed role meant to see who the students are, a receptionist, say,
# silently also opened their PKK scans, medical certificates and guardian
# consents. `canManageStudents` stays: editing a student's record without their
# formalities is not a role anyone composes, and the three built-in presets all
# carry `canViewDocuments` anyway, so they are unaffected either way.
DOCUMENT_VIEW_PERMISSION_KEYS = (
    "canViewDocuments",
    "canManageDocuments",
    "canManageStudents",
)
DOCUMENT_MANAGE_PERMISSION_KEYS = ("canManageDocuments", "canManageStudents")
EXAM_VIEW_PERMISSION_KEYS = (
    "canViewExams",
    "canManageExams",
    "canViewStudents",
    "canManageStudents",
)
EXAM_MANAGE_PERMISSION_KEYS = ("canManageExams", "canManageStudents")
STAFF_VIEW_PERMISSION_KEYS = (
    "canViewStaff",
    "canManageStaff",
    "canManageStaffPermissions",
)
STAFF_MANAGE_PERMISSION_KEYS = ("canManageStaff", "canManageStaffPermissions")
VEHICLE_VIEW_PERMISSION_KEYS = ("canViewVehicles", "canManageVehicles")
VEHICLE_MANAGE_PERMISSION_KEYS = ("canManageVehicles",)
PRICING_VIEW_PERMISSION_KEYS = (
    "canViewPricing",
    "canManagePricing",
    "canManageCourseCatalog",
)
PRICING_MANAGE_PERMISSION_KEYS = ("canManagePricing", "canManageCourseCatalog")
REVIEW_VIEW_PERMISSION_KEYS = ("canViewReviews", "canManageReviews")
FINANCE_VIEW_PERMISSION_KEYS = ("canViewFinances", "canManageFinances")
SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS = (
    "canViewSchoolSettings",
    "canEditSchoolSettings",
)
AVAILABILITY_VIEW_PERMISSION_KEYS = (
    "canTeachLessons",
    "canManageAvailability",
    "canViewSchoolSettings",
    "canEditSchoolSettings",
)
INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS = (
    "canTeachLessons",
    "canManageAvailability",
)
SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS = (
    "canManageAvailability",
    "canEditSchoolSettings",
)


def normalize_work_permissions(
    permissions: Mapping[str, Any] | None,
) -> dict[str, bool]:
    """Return a complete permission map containing every known work permission."""
    source = permissions or {}
    return {key: bool(source.get(key)) for key in WORK_PERMISSION_KEYS}


# ABAC-01 layer 2: role attributes (is_*) derived from the permission map. The
# tiers reproduce the role labels that were in use when ABAC-01 landed and never
# grant new access. The web heuristic they were once mirrored from is gone: the
# backend now emits `roleLabel` and the panel only renders it.
_OWNER_PERMISSION_KEYS = (
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageFinances",
    "canEditSchoolSettings",
    "canManageLessons",
)
_MANAGER_PERMISSION_KEYS = ("canManageStaff", "canManageFinances", "canEditSchoolSettings")
_OFFICE_PERMISSION_KEYS = ("canManageStudents", "canManageDocuments", "canManageLessons")


def resolve_role_attributes(permissions: Mapping[str, Any] | None) -> dict[str, bool]:
    """Derive ABAC role attributes (``is_*``) from a work-permission map.

    Deterministic and parity-preserving: it reproduces exactly the role tiers the
    web heuristic already computes from the same keys, so migrating existing
    memberships changes no role label and grants no new permission. Attributes are
    independent booleans (a full-access membership is owner *and* manager *and*
    ...); single-label precedence stays in the UI.
    """
    resolved = normalize_work_permissions(permissions)
    return {
        "is_owner": all(resolved[key] for key in _OWNER_PERMISSION_KEYS),
        "is_manager": any(resolved[key] for key in _MANAGER_PERMISSION_KEYS),
        "is_office": any(resolved[key] for key in _OFFICE_PERMISSION_KEYS),
        "is_instructor": resolved["canTeachLessons"],
    }


def resolve_role_label(permissions: Mapping[str, Any] | None) -> str:
    """Resolve the single Polish role label for a work-permission map.

    Single-label precedence (owner > manager > office > instructor > custom),
    computed from the same role attributes as ``resolve_role_attributes``. This
    is the only place the label is decided: the web heuristic it once mirrored
    was removed, and the panel renders the ``roleLabel`` emitted here."""
    attributes = resolve_role_attributes(permissions)
    if attributes["is_owner"]:
        return "Pełny dostęp"
    if attributes["is_manager"]:
        return "Manager"
    if attributes["is_office"]:
        return "Biuro"
    if attributes["is_instructor"]:
        return "Instruktor"
    return "Dostęp niestandardowy"


# Machine-readable counterpart to ``resolve_role_label``, same precedence, for
# filtering and sorting the staff roster (QA-WEB-036). Kept separate from the
# label so the two can change wording and matching independently; `None` is the
# "Dostęp niestandardowy" case, which the roster filter never has to name.
_ROLE_SLUG_PRECEDENCE = (
    ("is_owner", "owner"),
    ("is_manager", "manager"),
    ("is_office", "office"),
    ("is_instructor", "instructor"),
)


def resolve_role_slug(permissions: Mapping[str, Any] | None) -> str | None:
    """Resolve the single machine-readable role slug for a work-permission map.

    Same single-label precedence as ``resolve_role_label`` (owner > manager >
    office > instructor), returned as a stable English key instead of the
    Polish display label.
    """
    attributes = resolve_role_attributes(permissions)
    for attribute_key, slug in _ROLE_SLUG_PRECEDENCE:
        if attributes[attribute_key]:
            return slug
    return None


def has_work_permission(
    permissions: Mapping[str, Any] | None,
    permission_key: str,
) -> bool:
    """Check a raw permission mapping for a single permission key."""
    return bool((permissions or {}).get(permission_key))


def has_any_work_permission(
    permissions: Mapping[str, Any] | None,
    permission_keys: Iterable[str],
) -> bool:
    """Check a raw permission mapping for any permission key from a group."""
    return any(
        has_work_permission(permissions, permission_key) for permission_key in permission_keys
    )


def get_role_attributes(membership: Any) -> dict[str, bool]:
    """Role attributes of a membership, derived from its permissions.

    Deliberately **not** the ``is_*`` columns on the model. Those were filled
    once by the introducing migration and nothing has updated them since, no
    write path recomputes them and the editor that was meant to own them
    (``UST-01``) does not exist yet, so every membership created after that
    migration carries ``False`` in all four. Authorization that trusted them
    would fail closed today and, once an editor exists and permissions change
    underneath, fail open tomorrow.

    ``permissions`` is the map every gate already enforces, so deriving from it
    keeps role attributes in step with the access they describe by construction.
    """
    return resolve_role_attributes(getattr(membership, "permissions", None))


def has_school_permission(membership: Any, permission_key: str) -> bool:
    """Check whether a school staff membership has a single permission."""
    return has_work_permission(getattr(membership, "permissions", None), permission_key)


def has_any_school_permission(membership: Any, permission_keys: Iterable[str]) -> bool:
    """Check whether a school staff membership has any permission from a group."""
    return has_any_work_permission(getattr(membership, "permissions", None), permission_keys)
