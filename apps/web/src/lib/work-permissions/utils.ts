import { safeGet } from '@/utils/safe-get';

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

    // Reviews & quality metrics
    canViewReviews: 'Opinie i zdawalność',
    canManageReviews: 'Zarządzanie opiniami',

    // Finances
    canViewFinances: 'Finanse',
    canManageFinances: 'Zarządzanie finansami',

    // School configuration
    canViewSchoolSettings: 'Podgląd ustawień szkoły',
    canEditSchoolSettings: 'Ustawienia szkoły',

    // Statutory / whole-school operations
    canSignCompletionCertificate:
        'Podpisywanie zaświadczeń o ukończeniu szkolenia',
    canManageSchoolOperations: 'Zarządzanie działalnością szkoły',
} satisfies Record<PermissionKey, string>;

export const getPermissionLabel = (permission: PermissionKey): string => {
    const label = safeGet(PERMISSION_META, permission);
    if (!label) throw new Error('PERMISSION INFO NOT FOUND'); // should never happen
    return label;
};

export const PAIR_LEVEL_LABELS = {
    none: 'Brak',
    view: 'Podgląd',
    manage: 'Zarządzanie',
} as const;

// The owner's access card draws each view and manage key as one control under the
// pair's label: the backend's WORK_PERMISSION_PAIRS and WORK_PERMISSION_PAIR_LABELS.
export const PERMISSION_PAIRS: readonly [
    string,
    PermissionKey,
    PermissionKey,
][] = [
    ['Zajęcia', 'canViewLessons', 'canManageLessons'],
    [
        'Dokumentacja',
        'canViewLessonDocumentation',
        'canEditLessonDocumentation',
    ],
    ['Notatki instruktorskie', 'canViewTeachingNotes', 'canEditTeachingNotes'],
    ['Kursanci', 'canViewStudents', 'canManageStudents'],
    ['Egzaminy kursantów', 'canViewExams', 'canManageExams'],
    ['Dokumenty kursantów', 'canViewDocuments', 'canManageDocuments'],
    ['Kadra', 'canViewStaff', 'canManageStaff'],
    ['Pojazdy', 'canViewVehicles', 'canManageVehicles'],
    ['Cennik i katalog kursów', 'canViewPricing', 'canManagePricing'],
    ['Opinie i zdawalność', 'canViewReviews', 'canManageReviews'],
    ['Finanse', 'canViewFinances', 'canManageFinances'],
    ['Ustawienia szkoły', 'canViewSchoolSettings', 'canEditSchoolSettings'],
];

/** The switch as the owner finds it on the access card, quoted: a pair at its level, or a flag. */
export const describePermissionGrant = (permission: PermissionKey): string => {
    const pair = PERMISSION_PAIRS.find(([, view, manage]) =>
        [view, manage].includes(permission),
    );
    if (!pair) return `„${getPermissionLabel(permission)}”`;
    const level =
        permission === pair[1]
            ? PAIR_LEVEL_LABELS.view
            : PAIR_LEVEL_LABELS.manage;
    return `„${pair[0]}” na poziomie „${level}”`;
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
