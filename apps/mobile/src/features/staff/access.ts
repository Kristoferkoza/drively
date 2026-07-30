import {
    type WorkPermissionKey,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

/**
 * What a staff member can do, in areas rather than keys.
 *
 * The stored map has 35 keys and the backend keeps their labels; repeating all of
 * them here would be a third copy of that list, and a phone reading 35 rows tells
 * nobody anything anyway. The question a school owner actually has is coarser:
 * which parts of the school does this person reach, and can they change things
 * there or only look.
 *
 * Deliberately not a preset name. Permissions are the truth and a preset is not
 * stored (ABAC-05), so a map that happens to equal the instructor preset is not
 * evidence that anybody chose "instructor".
 */
export type AccessLevel = 'manage' | 'view' | 'none';

export type AccessArea = {
    label: string;
    level: AccessLevel;
};

const AREAS: readonly {
    label: string;
    view: readonly WorkPermissionKey[];
    manage: readonly WorkPermissionKey[];
}[] = [
    {
        label: 'Jazdy',
        view: ['canTeachLessons', 'canViewLessons'],
        manage: ['canManageLessons'],
    },
    {
        label: 'Dokumentacja jazd',
        view: ['canViewLessonDocumentation'],
        manage: ['canEditLessonDocumentation', 'canCorrectLessonDocumentation'],
    },
    {
        label: 'Kursanci',
        view: ['canViewStudents'],
        manage: ['canManageStudents'],
    },
    {
        label: 'Egzaminy',
        view: ['canViewExams'],
        manage: ['canManageExams'],
    },
    {
        label: 'Dokumenty',
        view: ['canViewDocuments'],
        manage: ['canManageDocuments'],
    },
    {
        label: 'Kadra',
        view: ['canViewStaff'],
        manage: ['canManageStaff', 'canManageStaffPermissions'],
    },
    {
        label: 'Pojazdy',
        view: ['canViewVehicles'],
        manage: ['canManageVehicles'],
    },
    {
        label: 'Oferta i ceny',
        view: ['canViewPricing'],
        manage: ['canManagePricing', 'canManageCourseCatalog'],
    },
    {
        label: 'Finanse',
        view: ['canViewFinances'],
        manage: ['canManageFinances'],
    },
    {
        label: 'Ustawienia szkoły',
        view: ['canViewSchoolSettings'],
        manage: ['canEditSchoolSettings'],
    },
];

export function describeAccess(permissions: WorkPermissions): AccessArea[] {
    return AREAS.map((area) => {
        // Managing implies reaching: a key that lets somebody change lessons is
        // reported as "zarządza" even where the matching view key is off, because
        // the backend's capability resolution treats it the same way.
        if (area.manage.some((key) => permissions[key])) {
            return { label: area.label, level: 'manage' as const };
        }
        if (area.view.some((key) => permissions[key])) {
            return { label: area.label, level: 'view' as const };
        }
        return { label: area.label, level: 'none' as const };
    });
}

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
    manage: 'Zarządza',
    view: 'Podgląd',
    none: 'Brak',
};
