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
    # Absorbed the three actions that could not be withheld separately: every
    # one of them was also opened by canManageLessons, so unticking it changed
    # nothing for anyone who managed lessons, and the office preset advertised
    # three False values it in fact held. Correction, export and the audit log
    # now travel with editing.
    "canEditLessonDocumentation": "Zarządzanie dokumentacją lekcji",
    "canSignLessonDocumentation": "Podpisywanie dokumentacji lekcji",
    "canViewTeachingNotes": "Podgląd notatek instruktorskich",
    "canEditTeachingNotes": "Edycja notatek instruktorskich",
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
    # Absorbed canManageCourseCatalog, which shared this key's only gate group
    # and was checked separately nowhere outside the demo seed. Two checkboxes
    # over one gate promise a choice that does not exist.
    "canManagePricing": "Zarządzanie cennikiem i katalogiem kursów",
    "canViewReviews": "Opinie i zdawalność",
    "canManageReviews": "Zarządzanie opiniami",
    "canViewFinances": "Finanse",
    "canManageFinances": "Zarządzanie finansami",
    "canViewSchoolSettings": "Podgląd ustawień szkoły",
    "canEditSchoolSettings": "Ustawienia szkoły",
    # QA-SEC-003: statutory authorization. These two are the gates for actions
    # that once read the derived manager badge as if it were a permission; the
    # badge itself is gone, and reach lives in SchoolStaffMembership.data_scope.
    "canSignCompletionCertificate": "Podpisywanie zaświadczeń o ukończeniu szkolenia",
    # Narrowed to what it actually guards once the whole-school reach moved to
    # SchoolStaffMembership.data_scope: closing a course and receiving the
    # weekly report. A label wider than its gate is how canManageStaff and
    # canManageFinances used to get ticked "just in case".
    "canManageSchoolOperations": "Zamykanie kursów i raport szkoły",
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
# ``canEditLessonDocumentation`` belongs here, and its absence was a bug: the
# holder of the edit key alone had write access to a document they could not
# open. Managing implies viewing everywhere else in this file; these two note
# groups were the exceptions, and the pair control in the panel would have made
# the contradiction visible on screen.
LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS = (
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canManageLessons",
    "canTeachLessons",
)
# Correction, export and the audit log used to be three separate groups keyed on
# three separate permissions. All three were also opened by canManageLessons, so
# none of them could be withheld from anyone who managed lessons; they now share
# this group, and the capability names they back are unchanged.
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
    "canEditTeachingNotes",
    "canManageLessons",
    "canTeachLessons",
)
LESSON_TEACHING_NOTE_EDIT_PERMISSION_KEYS = (
    "canEditTeachingNotes",
    "canManageLessons",
    "canTeachLessons",
)
STUDENT_VIEW_PERMISSION_KEYS = ("canViewStudents", "canManageStudents")
STUDENT_MANAGE_PERMISSION_KEYS = ("canManageStudents",)
CHAT_PERMISSION_KEYS = ("canManageStudents", "canTeachLessons")
# L26-ABAC-07 removed `canViewStudents` from here, for the reason it still
# gives: a permission meant to show who the students are should not open their
# PKK scans and medical certificates. `canManageStudents` stayed, and has now
# gone the same way, together with its equivalents in the exam groups. The
# argument that kept it ("editing a student without their formalities is not a
# role anyone composes") assumed the composer could see what they were granting.
# On a screen that names one group "Kursanci" and another "Dokumenty", ticking
# the first and leaving the second is exactly a choice someone makes.
DOCUMENT_VIEW_PERMISSION_KEYS = ("canViewDocuments", "canManageDocuments")
DOCUMENT_MANAGE_PERMISSION_KEYS = ("canManageDocuments",)
EXAM_VIEW_PERMISSION_KEYS = ("canViewExams", "canManageExams")
EXAM_MANAGE_PERMISSION_KEYS = ("canManageExams",)
STAFF_VIEW_PERMISSION_KEYS = (
    "canViewStaff",
    "canManageStaff",
    "canManageStaffPermissions",
)
STAFF_MANAGE_PERMISSION_KEYS = ("canManageStaff", "canManageStaffPermissions")
VEHICLE_VIEW_PERMISSION_KEYS = ("canViewVehicles", "canManageVehicles")
VEHICLE_MANAGE_PERMISSION_KEYS = ("canManageVehicles",)
PRICING_VIEW_PERMISSION_KEYS = ("canViewPricing", "canManagePricing")
PRICING_MANAGE_PERMISSION_KEYS = ("canManagePricing",)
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


# Keys whose gate answers by school, never by the stored reach. Not a gate
# group (the frozen snapshot in test_permission_groups.py reads every
# ``*_PERMISSION_KEYS`` name), a rule about the pair a key forms with the
# stored scope. Each one names
# the place that makes it so; a key belongs here when at least one route it
# opens resolves its rows without consulting ``data_scope``:
#
# - ``canManageLessons``: every helper in ``services/lesson_documentation/
#   access.py`` answers ``True`` on ``lessons:manage`` before object scope, and
#   the free-slot list opens every instructor's week.
# - ``canManageStudents``: the training register (``api/training_register.py``),
#   the authority reports (``services/authority_report.py``), the attendance
#   candidates of a theory class and the inquiry queue read the whole school.
# - ``canManageStaff``: the join-request queue is the school's, not anyone's.
# - ``canManageStaffPermissions``: the access card reaches whom the roster lists,
#   and a roster scoped to own rows lists one person, whose own card the editor
#   refuses.
# - ``canManageSchoolOperations``: the weekly report describes the whole school.
#
# Paired with the ``OWN`` scope such a key contradicts itself: the lists show one
# person's rows while the gate hands over everyone's. The pair is refused where
# a membership is written (``services/membership.py::reject_scope_contradiction``)
# rather than narrowed in the selectors, which would silence notifications a
# school-wide member rightly receives (owner's decision, 2026-09-04, QA-26).
SCHOOL_REACH_KEYS = (
    "canManageLessons",
    "canManageStudents",
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageSchoolOperations",
)

# The office half of the documentation gates. ``access.py`` reads each of these
# as "any lesson in reach" unless ``canTeachLessons`` narrows it to the member's
# own lessons, so with ``OWN`` they contradict the scope exactly when the member
# teaches nothing.
OFFICE_DOCUMENTATION_KEYS = (
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canViewTeachingNotes",
    "canEditTeachingNotes",
)

# Keys that come in pairs: viewing and managing the same area. Every manage key
# here is a member of its own view gate group, so "manage without view" is not a
# configuration but a mistake, and the panel renders each pair as one control
# with three states rather than two checkboxes that can contradict each other.
# The order matters: (view, manage).
WORK_PERMISSION_PAIRS = {
    "lessons": ("canViewLessons", "canManageLessons"),
    "lesson_documentation": (
        "canViewLessonDocumentation",
        "canEditLessonDocumentation",
    ),
    "teaching_notes": ("canViewTeachingNotes", "canEditTeachingNotes"),
    "students": ("canViewStudents", "canManageStudents"),
    "exams": ("canViewExams", "canManageExams"),
    "documents": ("canViewDocuments", "canManageDocuments"),
    "staff": ("canViewStaff", "canManageStaff"),
    "vehicles": ("canViewVehicles", "canManageVehicles"),
    "pricing": ("canViewPricing", "canManagePricing"),
    "reviews": ("canViewReviews", "canManageReviews"),
    "finances": ("canViewFinances", "canManageFinances"),
    "settings": ("canViewSchoolSettings", "canEditSchoolSettings"),
}


def normalize_work_permissions(
    permissions: Mapping[str, Any] | None,
) -> dict[str, bool]:
    """Return a complete permission map containing every known work permission.

    Also closes every pair: a manage key implies its view key. The invariant
    lives here rather than in the form because the form is not the only way in,
    and because "manage without view" is a write the system already treats as
    equivalent to full access. Normalising it is honest; rejecting it would
    punish a seed, a script or an older client for a state we understand.
    """
    source = permissions or {}
    resolved = {key: bool(source.get(key)) for key in WORK_PERMISSION_KEYS}
    for view_key, manage_key in WORK_PERMISSION_PAIRS.values():
        if resolved[manage_key]:
            resolved[view_key] = True
    return resolved


# What a pair is called when its two keys are drawn as one control. Not derived
# from either key's label: "Podgląd zajęć" and "Zarządzanie zajęciami" both
# describe a level, the control describes the thing the level applies to.
WORK_PERMISSION_PAIR_LABELS = {
    "lessons": "Zajęcia",
    "lesson_documentation": "Dokumentacja",
    "teaching_notes": "Notatki instruktorskie",
    "students": "Kursanci",
    "exams": "Egzaminy kursantów",
    "documents": "Dokumenty kursantów",
    "staff": "Kadra",
    "vehicles": "Pojazdy",
    "pricing": "Cennik i katalog kursów",
    "reviews": "Opinie i zdawalność",
    "finances": "Finanse",
    "settings": "Ustawienia szkoły",
}

# The panel's own grouping of permissions, and the only one: web and mobile draw
# what this declares rather than keeping a copy each. Every key belongs to
# exactly one group, which is what lets a group header offer a master checkbox
# that does not lie. Pairs render as three-state controls, flags as checkboxes.
WORK_PERMISSION_GROUPS = (
    {
        "key": "lessons",
        "label": "Jazdy",
        "pairs": ("lessons",),
        "flags": ("canTeachLessons", "canManageAvailability"),
    },
    {
        "key": "lesson_documentation",
        "label": "Dokumentacja jazd",
        "pairs": ("lesson_documentation", "teaching_notes"),
        "flags": ("canSignLessonDocumentation",),
    },
    {
        "key": "students",
        "label": "Kursanci",
        "pairs": ("students",),
        "flags": ("canSignCompletionCertificate",),
    },
    {"key": "exams", "label": "Egzaminy", "pairs": ("exams",), "flags": ()},
    {"key": "documents", "label": "Dokumenty", "pairs": ("documents",), "flags": ()},
    {
        "key": "staff",
        "label": "Kadra",
        "pairs": ("staff",),
        "flags": ("canManageStaffPermissions",),
    },
    {"key": "vehicles", "label": "Pojazdy", "pairs": ("vehicles",), "flags": ()},
    {"key": "pricing", "label": "Oferta i ceny", "pairs": ("pricing",), "flags": ()},
    {"key": "finances", "label": "Finanse", "pairs": ("finances",), "flags": ()},
    {
        "key": "reviews",
        "label": "Opinie i ogłoszenia",
        "pairs": ("reviews",),
        "flags": ("canManageAnnouncements",),
    },
    {
        "key": "settings",
        "label": "Ustawienia szkoły",
        "pairs": ("settings",),
        "flags": ("canManageSchoolOperations",),
    },
)

# Access a membership holds without the owner ticking it in that group, because
# a key from another group opens it. These are deliberate and stay; what changes
# is that the panel says so instead of leaving the control looking like the
# whole truth. ``group`` names the group the access belongs to, ``when`` the key
# that grants it.
#
# Every entry here must correspond to a real gate group, and every real
# cross-group implication must be listed or waived: without that test in both
# directions this becomes a third copy of the policy, which is the thing this
# refactor removes.
WORK_PERMISSION_IMPLICATIONS = (
    {
        "when": "canTeachLessons",
        "group": "lesson_documentation",
        "label": "Uzupełnianie i podpis dokumentacji własnych jazd",
    },
    {
        "when": "canTeachLessons",
        "group": "lesson_documentation",
        "label": "Notatki instruktorskie do własnych jazd",
    },
    {
        "when": "canTeachLessons",
        "group": "students",
        "label": "Czat z kursantem, którego uczy",
    },
    {
        "when": "canManageLessons",
        "group": "lesson_documentation",
        "label": "Pełna dokumentacja jazd całej szkoły",
    },
)


def resolve_work_permission_implications(
    permissions: Mapping[str, Any] | None,
) -> list[dict[str, str]]:
    """Return the implications a permission map currently triggers."""
    resolved = normalize_work_permissions(permissions)
    return [
        {
            "group": entry["group"],
            "label": entry["label"],
            "via": WORK_PERMISSION_LABELS[entry["when"]],
        }
        for entry in WORK_PERMISSION_IMPLICATIONS
        if resolved[entry["when"]]
    ]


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


def has_school_permission(membership: Any, permission_key: str) -> bool:
    """Check whether a school staff membership has a single permission."""
    return has_work_permission(getattr(membership, "permissions", None), permission_key)


def has_any_school_permission(membership: Any, permission_keys: Iterable[str]) -> bool:
    """Check whether a school staff membership has any permission from a group."""
    return has_any_work_permission(getattr(membership, "permissions", None), permission_keys)
