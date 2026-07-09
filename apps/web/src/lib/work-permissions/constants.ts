import type { WorkPermissions } from './schemas';
import { PERMISSION_META, type PermissionKey } from './utils';

export const PERMISSION_KEYS = Object.keys(PERMISSION_META) as PermissionKey[];

type PermissionAreaKey =
    | 'lessons'
    | 'students'
    | 'documents'
    | 'exams'
    | 'staff'
    | 'vehicles'
    | 'announcements'
    | 'pricing'
    | 'reviews'
    | 'reports'
    | 'finances'
    | 'settings';

interface PermissionArea {
    key: PermissionAreaKey;
    label: string;
    enabled: (permissions: WorkPermissions) => boolean;
}

export const PERMISSION_AREAS: PermissionArea[] = [
    {
        key: 'lessons',
        label: 'Zajęcia',
        enabled: (p) =>
            p.canTeachLessons ||
            p.canViewLessons ||
            p.canManageLessons ||
            p.canViewLessonDocumentation ||
            p.canEditLessonDocumentation ||
            p.canSignLessonDocumentation ||
            p.canViewTeachingNotes ||
            p.canEditTeachingNotes ||
            p.canExportLessonDocumentation ||
            p.canViewLessonDocumentationAuditLog ||
            p.canCorrectLessonDocumentation ||
            p.canManageAvailability,
    },
    {
        key: 'students',
        label: 'Kursanci',
        enabled: (p) => p.canViewStudents || p.canManageStudents,
    },
    {
        key: 'documents',
        label: 'Dokumenty',
        enabled: (p) => p.canViewDocuments || p.canManageDocuments,
    },
    {
        key: 'exams',
        label: 'Egzaminy',
        enabled: (p) => p.canViewExams || p.canManageExams,
    },
    {
        key: 'staff',
        label: 'Kadra',
        enabled: (p) =>
            p.canViewStaff || p.canManageStaff || p.canManageStaffPermissions,
    },
    {
        key: 'vehicles',
        label: 'Pojazdy',
        enabled: (p) => p.canViewVehicles || p.canManageVehicles,
    },
    {
        key: 'announcements',
        label: 'Ogłoszenia',
        enabled: (p) => p.canManageAnnouncements,
    },
    {
        key: 'pricing',
        label: 'Cennik i kursy',
        enabled: (p) =>
            p.canViewPricing || p.canManagePricing || p.canManageCourseCatalog,
    },
    {
        key: 'reviews',
        label: 'Opinie i zdawalność',
        enabled: (p) => p.canViewReviews || p.canManageReviews,
    },
    {
        key: 'reports',
        label: 'Raporty',
        enabled: (p) => p.canViewReports || p.canExportReports,
    },
    {
        key: 'finances',
        label: 'Finanse',
        enabled: (p) => p.canViewFinances || p.canManageFinances,
    },
    {
        key: 'settings',
        label: 'Ustawienia',
        enabled: (p) => p.canViewSchoolSettings || p.canEditSchoolSettings,
    },
];

export const getEnabledPermissionAreas = (permissions: WorkPermissions) =>
    PERMISSION_AREAS.filter((area) => area.enabled(permissions));
