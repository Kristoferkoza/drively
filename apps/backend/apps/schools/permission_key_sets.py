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


# Neither student key opens this group: a permission that shows who the students
# are must not also open their PKK scans and medical certificates. On a screen
# naming one group "Kursanci" and another "Dokumenty", ticking one and leaving
# the other is a choice somebody makes on purpose.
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


# Keys whose gate answers by school and never by the stored reach, because at
# least one route they open resolves its rows without consulting ``data_scope``:
# lesson documentation and the free-slot list, the training register and the
# authority reports, the join-request queue, the access card, and the weekly
# school report.
#
# Paired with the ``OWN`` scope such a key contradicts itself, so the pair is
# refused where a membership is written
# (``services/membership.py::reject_scope_contradiction``) rather than narrowed
# in the selectors, which would silence notifications a school-wide member
# rightly receives.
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
