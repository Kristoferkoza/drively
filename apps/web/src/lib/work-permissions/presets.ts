import type { WorkPermissions } from './schemas';

export const EMPTY_WORK_PERMISSIONS: WorkPermissions = {
    canTeachLessons: false,
    canViewLessons: false,
    canManageLessons: false,
    canViewLessonDocumentation: false,
    canEditLessonDocumentation: false,
    canSignLessonDocumentation: false,
    canViewTeachingNotes: false,
    canEditTeachingNotes: false,
    canExportLessonDocumentation: false,
    canViewLessonDocumentationAuditLog: false,
    canCorrectLessonDocumentation: false,
    canManageAvailability: false,
    canViewStudents: false,
    canManageStudents: false,
    canViewDocuments: false,
    canManageDocuments: false,
    canViewExams: false,
    canManageExams: false,
    canViewStaff: false,
    canManageStaff: false,
    canManageStaffPermissions: false,
    canViewVehicles: false,
    canManageVehicles: false,
    canManageAnnouncements: false,
    canViewPricing: false,
    canManagePricing: false,
    canManageCourseCatalog: false,
    canViewReviews: false,
    canManageReviews: false,
    canViewFinances: false,
    canManageFinances: false,
    canViewSchoolSettings: false,
    canEditSchoolSettings: false,
    canSignCompletionCertificate: false,
    canManageSchoolOperations: false,
};

export const INSTRUCTOR_WORK_PERMISSIONS: WorkPermissions = {
    ...EMPTY_WORK_PERMISSIONS,
    canTeachLessons: true,
    canViewLessons: true,
    canViewLessonDocumentation: true,
    canSignLessonDocumentation: true,
    canViewTeachingNotes: true,
    canEditTeachingNotes: true,
    canViewStudents: true,
    canViewDocuments: true,
    canViewExams: true,
    canViewVehicles: true,
    canViewPricing: true,
    canViewReviews: true,
    canViewSchoolSettings: true,
};

/**
 * Front desk: runs the school's day-to-day work, but stops short of the
 * money and of staff administration, since whoever can grant permissions
 * can grant them to themselves. Mirrors `OFFICE_WORK_PERMISSIONS` from the
 * backend (ABAC-05).
 */
export const OFFICE_WORK_PERMISSIONS: WorkPermissions = {
    ...EMPTY_WORK_PERMISSIONS,
    canViewLessons: true,
    canManageLessons: true,
    canViewLessonDocumentation: true,
    canEditLessonDocumentation: true,
    canViewStudents: true,
    canManageStudents: true,
    canViewDocuments: true,
    canManageDocuments: true,
    canViewExams: true,
    canManageExams: true,
    canViewStaff: true,
    canViewVehicles: true,
    canManageAnnouncements: true,
    canViewPricing: true,
    canViewReviews: true,
    canViewSchoolSettings: true,
};

export const MANAGER_WORK_PERMISSIONS: WorkPermissions = {
    canTeachLessons: true,
    canViewLessons: true,
    canManageLessons: true,
    canViewLessonDocumentation: true,
    canEditLessonDocumentation: true,
    canSignLessonDocumentation: true,
    canViewTeachingNotes: true,
    canEditTeachingNotes: true,
    canExportLessonDocumentation: true,
    canViewLessonDocumentationAuditLog: true,
    canCorrectLessonDocumentation: true,
    canManageAvailability: true,
    canViewStudents: true,
    canManageStudents: true,
    canViewDocuments: true,
    canManageDocuments: true,
    canViewExams: true,
    canManageExams: true,
    canViewStaff: true,
    canManageStaff: true,
    canManageStaffPermissions: true,
    canViewVehicles: true,
    canManageVehicles: true,
    canManageAnnouncements: true,
    canViewPricing: true,
    canManagePricing: true,
    canManageCourseCatalog: true,
    canViewReviews: true,
    canManageReviews: true,
    canViewFinances: true,
    canManageFinances: true,
    canViewSchoolSettings: true,
    canEditSchoolSettings: true,
    canSignCompletionCertificate: true,
    canManageSchoolOperations: true,
};

// The presets an admin can hand out (ONB-01 grant, UST-01 edit). Keys mirror the
// backend registry `WORK_PERMISSION_PRESETS` (apps/schools/permissions.py), the
// API takes the key, so a drifting key is a 400, not a silent wrong grant; the
// enabled sets themselves are pinned by tests on both sides.
//
// Ordered by increasing access, so the least-privilege option is the first one
// read rather than the one buried at the bottom. Descriptions name the LIMIT,
// not the grant: the reason to read this before clicking is to notice that the
// front desk reaches the paperwork but not the money.
export type WorkPermissionPresetKey = 'INSTRUCTOR' | 'OFFICE' | 'OWNER';

export const WORK_PERMISSION_PRESET_OPTIONS: readonly {
    key: WorkPermissionPresetKey;
    label: string;
    description: string;
}[] = [
    {
        key: 'INSTRUCTOR',
        label: 'Instruktor',
        description:
            'Własne jazdy, dokumentacja i podgląd kursantów. Bez edycji danych szkoły.',
    },
    {
        key: 'OFFICE',
        label: 'Sekretariat',
        description:
            'Zapisy, dokumenty, egzaminy i harmonogram. Bez finansów i bez nadawania uprawnień.',
    },
    {
        key: 'OWNER',
        label: 'Pełny dostęp',
        description:
            'Pełen dostęp do szkoły, w tym finansów i uprawnień kadry.',
    },
];
