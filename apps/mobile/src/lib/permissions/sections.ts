import {
    hasAnyPermission,
    type WorkPermissionKey,
    type WorkPermissions,
} from './workPermissions';

// Section-level (view) access, mirroring the web canAccessSchoolSection
// (apps/web/src/lib/work-permissions/access.ts), which in turn mirrors the
// backend permission-group constants in apps/schools/permissions.py. A section
// is reachable if the user has ANY of its view/manage keys — the backend still
// authorizes every write, so this only decides what nav/UI to show.
//
// Only the view groups the nav needs are listed; the finer manage/edit groups
// are added when a screen actually gates a write on them.
export type SchoolSectionKey =
    | 'lessons'
    | 'students'
    | 'documents'
    | 'exams'
    | 'staff'
    | 'vehicles'
    | 'pricing'
    | 'reviews'
    | 'reports'
    | 'finances'
    | 'settings'
    | 'availability';

const SECTION_VIEW_KEYS: Record<
    SchoolSectionKey,
    readonly WorkPermissionKey[]
> = {
    lessons: ['canTeachLessons', 'canViewLessons', 'canManageLessons'],
    students: ['canViewStudents', 'canManageStudents'],
    documents: [
        'canViewDocuments',
        'canManageDocuments',
        'canViewStudents',
        'canManageStudents',
    ],
    exams: [
        'canViewExams',
        'canManageExams',
        'canViewStudents',
        'canManageStudents',
    ],
    staff: ['canViewStaff', 'canManageStaff', 'canManageStaffPermissions'],
    vehicles: ['canViewVehicles', 'canManageVehicles'],
    pricing: ['canViewPricing', 'canManagePricing', 'canManageCourseCatalog'],
    reviews: ['canViewReviews', 'canManageReviews'],
    reports: ['canViewReports', 'canExportReports'],
    finances: ['canViewFinances', 'canManageFinances'],
    settings: ['canViewSchoolSettings', 'canEditSchoolSettings'],
    availability: [
        'canTeachLessons',
        'canManageAvailability',
        'canViewSchoolSettings',
        'canEditSchoolSettings',
    ],
};

export function canAccessSchoolSection(
    permissions: WorkPermissions,
    section: SchoolSectionKey,
): boolean {
    return hasAnyPermission(permissions, SECTION_VIEW_KEYS[section]);
}
