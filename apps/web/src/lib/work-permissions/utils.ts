import { safeGet } from '@/utils/safeGet';

import type { WorkPermissions } from './schemas';

export type PermissionKey = keyof WorkPermissions;

export const PERMISSION_META = {
    // Lessons & instructor workflow
    canTeachLessons: 'Prowadzenie zajęć',
    canViewLessons: 'Podgląd zajęć',
    canManageLessons: 'Zarządzanie zajęciami',
    canViewLessonDocumentation: 'Podgląd dokumentacji lekcji',
    canEditLessonDocumentation: 'Edycja dokumentacji lekcji',
    canSignLessonDocumentation: 'Podpisywanie dokumentacji lekcji',
    canViewTeachingNotes: 'Podgląd notatek instruktorskich',
    canEditTeachingNotes: 'Edycja notatek instruktorskich',
    canExportLessonDocumentation: 'Eksport dokumentacji lekcji',
    canViewLessonDocumentationAuditLog: 'Historia zmian dokumentacji lekcji',
    canCorrectLessonDocumentation: 'Korekty dokumentacji lekcji',
    canManageAvailability: 'Dostępność kadry',

    // Students
    canViewStudents: 'Kursanci',
    canManageStudents: 'Edycja kursantów',
    canViewDocuments: 'Dokumenty kursantów',
    canManageDocuments: 'Edycja dokumentów kursantów',
    canViewExams: 'Egzaminy kursantów',
    canManageExams: 'Edycja egzaminów kursantów',

    // Staff
    canViewStaff: 'Kadra',
    canManageStaff: 'Edycja kadry',
    canManageStaffPermissions: 'Uprawnienia kadry',

    // Vehicles
    canViewVehicles: 'Pojazdy',
    canManageVehicles: 'Zarządzanie pojazdami',

    // Announcements & internal communication
    canManageAnnouncements: 'Zarządzanie ogłoszeniami',

    // Pricing & course offer
    canViewPricing: 'Cennik',
    canManagePricing: 'Edycja cennika',
    canManageCourseCatalog: 'Katalog kursów',

    // Reviews & quality metrics
    canViewReviews: 'Opinie i zdawalność',
    canManageReviews: 'Zarządzanie opiniami',

    // Finances
    canViewFinances: 'Finanse',
    canManageFinances: 'Zarządzanie finansami',

    // School configuration
    canViewSchoolSettings: 'Podgląd ustawień szkoły',
    canEditSchoolSettings: 'Ustawienia szkoły',

    // Statutory / whole-school operations (QA-SEC-003)
    canSignCompletionCertificate:
        'Podpisywanie zaświadczeń o ukończeniu szkolenia',
    canManageSchoolOperations: 'Zarządzanie działalnością szkoły',
} satisfies Record<PermissionKey, string>;

export const getPermissionLabel = (permission: PermissionKey): string => {
    const label = safeGet(PERMISSION_META, permission);
    if (!label) throw new Error('PERMISSION INFO NOT FOUND'); // should never happen
    return label;
};

export const hasPermission = (
    permissions: WorkPermissions,
    permission: PermissionKey,
): boolean => {
    const permissionValue = safeGet(permissions, permission);
    if (typeof permissionValue !== 'boolean') {
        throw new Error('PERMISSION VALUE NOT FOUND'); // should never happen
    }

    return permissionValue;
};
