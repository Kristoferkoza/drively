LESSON_VIEW_PERMISSION_KEYS = (
    "canTeachLessons",
    "canViewLessons",
    "canManageLessons",
)


LESSON_MANAGE_PERMISSION_KEYS = ("canManageLessons",)


# ``canEditLessonDocumentation`` belongs here: managing implies viewing everywhere in this
# file, and without it the edit key alone wrote a document its holder could not open.
LESSON_DOCUMENTATION_VIEW_PERMISSION_KEYS = (
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canManageLessons",
    "canTeachLessons",
)


# Correction, export and the audit log share one group, since canManageLessons opened
# all three anyway; the capability names they back are unchanged.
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


# Neither student key opens documents: seeing who the students are must not open their
# PKK scans and medical certificates.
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


# Keys whose gate answers by school, never by stored reach (a route they open ignores
# ``data_scope``). With ``OWN`` they contradict it, so the pair is refused on write
# (``reject_scope_contradiction``): narrowing selectors would silence rightful notifications.
SCHOOL_REACH_KEYS = (
    "canManageLessons",
    "canManageStudents",
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageSchoolOperations",
)


# The office half of the documentation gates: ``access.py`` reads each as any lesson in reach
# unless ``canTeachLessons`` narrows it, so with ``OWN`` they contradict a member who teaches nothing.
OFFICE_DOCUMENTATION_KEYS = (
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canViewTeachingNotes",
    "canEditTeachingNotes",
)
