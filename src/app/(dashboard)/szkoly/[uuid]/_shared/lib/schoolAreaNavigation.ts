import {
    BookOpenCheck,
    Building2,
    CalendarDays,
    Clock,
    CarFront,
    ClipboardList,
    Star,
    UserCog,
    Users,
    WalletCards,
    type LucideIcon,
} from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

import { schoolRoutes } from '@/lib/routes';
import {
    canAccessSchoolSection,
    type WorkPermissions,
} from '@/lib/work-permissions';

export type SchoolAreaKey =
    | 'school'
    | 'operations'
    | 'lessons'
    | 'students'
    | 'staff'
    | 'vehicles'
    | 'finances'
    | 'quality';

export type SchoolOperationTabKey =
    | 'todo'
    | 'queue'
    | 'firstLesson'
    | 'proposals'
    | 'lessonSettlements';

export type SchoolStudentTabKey = 'active' | 'waitingInstructor';

export interface SchoolAreaDefinition {
    key: SchoolAreaKey;
    title: string;
    description: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolOperationTabDefinition {
    key: SchoolOperationTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolStudentTabDefinition {
    key: SchoolStudentTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
}

const canAccessStudentOperations = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students') &&
    permissions.canManageStudents;

export const canAccessStudentArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students');

export const canAccessWaitingInstructorQueue = (
    permissions: WorkPermissions,
) => canAccessStudentArea(permissions) && permissions.canManageStudents;

export const canAccessFirstLessonPlanning = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students') &&
    canAccessSchoolSection(permissions, 'lessons') &&
    (permissions.canManageLessons || permissions.canManageStudents);

export const canAccessLessonSettlements = (permissions: WorkPermissions) =>
    permissions.canTeachLessons || permissions.canManageLessons;

export const canAccessSchoolOperations = (permissions: WorkPermissions) =>
    canAccessStudentOperations(permissions) ||
    canAccessFirstLessonPlanning(permissions) ||
    canAccessLessonSettlements(permissions);

export const schoolAreaDefinitions: SchoolAreaDefinition[] = [
    {
        key: 'school',
        title: 'Szkoła',
        description: 'Profil, ogłoszenia i ustawienia organizacyjne',
        icon: Building2,
        href: (schoolUuid) => schoolRoutes.school.format({ schoolUuid }),
        canAccess: () => true,
    },
    {
        key: 'operations',
        title: 'Operacje',
        description: 'Sprawy wymagające reakcji biura lub instruktora',
        icon: ClipboardList,
        href: (schoolUuid) => schoolRoutes.operations.format({ schoolUuid }),
        canAccess: canAccessSchoolOperations,
    },
    {
        key: 'lessons',
        title: 'Lekcje',
        description: 'Plan jazd, historia i rozliczanie zajęć',
        icon: CalendarDays,
        href: (schoolUuid) => schoolRoutes.lessons.format({ schoolUuid }),
        canAccess: (permissions) => canAccessSchoolSection(permissions, 'lessons'),
    },
    {
        key: 'students',
        title: 'Kursanci',
        description: 'Lista, postęp, dokumenty i egzaminy kursantów',
        icon: Users,
        href: (schoolUuid) => schoolRoutes.students.format({ schoolUuid }),
        canAccess: canAccessStudentArea,
    },
    {
        key: 'staff',
        title: 'Instruktorzy',
        description: 'Zespół, dostępność i obłożenie instruktorów',
        icon: UserCog,
        href: (schoolUuid) => schoolRoutes.staff.format({ schoolUuid }),
        canAccess: (permissions) => canAccessSchoolSection(permissions, 'staff'),
    },
    {
        key: 'vehicles',
        title: 'Pojazdy',
        description: 'Flota, dostępność i status pojazdów',
        icon: CarFront,
        href: (schoolUuid) => schoolRoutes.vehicles.format({ schoolUuid }),
        canAccess: (permissions) =>
            canAccessSchoolSection(permissions, 'vehicles'),
    },
    {
        key: 'finances',
        title: 'Finanse',
        description: 'Wpłaty, rozliczenia, oferta i ceny',
        icon: WalletCards,
        href: (schoolUuid) => schoolRoutes.finances.format({ schoolUuid }),
        canAccess: (permissions) =>
            canAccessSchoolSection(permissions, 'finances'),
    },
    {
        key: 'quality',
        title: 'Opinie i jakość',
        description: 'Opinie, zdawalność i jakość obsługi',
        icon: Star,
        href: (schoolUuid) => schoolRoutes.reviews.format({ schoolUuid }),
        canAccess: (permissions) =>
            canAccessSchoolSection(permissions, 'reviews'),
    },
];


export const schoolStudentTabDefinitions: SchoolStudentTabDefinition[] = [
    {
        key: 'active',
        value: '',
        label: 'Aktywni',
        icon: Users,
        href: (schoolUuid) => schoolRoutes.students.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessStudentArea,
    },
    {
        key: 'waitingInstructor',
        value: 'oczekujacy',
        label: 'Kolejka do instruktora',
        icon: Clock,
        href: (schoolUuid) =>
            schoolRoutes.studentsWaitingInstructor.format({ schoolUuid }),
        canAccess: canAccessWaitingInstructorQueue,
    },
];

export const schoolOperationTabDefinitions: SchoolOperationTabDefinition[] = [
    {
        key: 'todo',
        value: '',
        label: 'Do zrobienia',
        icon: ClipboardList,
        href: (schoolUuid) => schoolRoutes.operations.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessSchoolOperations,
    },
    {
        key: 'queue',
        value: 'kolejka',
        label: 'Kolejka',
        icon: Users,
        href: (schoolUuid) =>
            schoolRoutes.operationsTab.format({ schoolUuid, tab: 'kolejka' }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'firstLesson',
        value: 'pierwsza-jazda',
        label: 'Pierwsza jazda',
        icon: CalendarDays,
        href: (schoolUuid) =>
            schoolRoutes.operationsTab.format({
                schoolUuid,
                tab: 'pierwsza-jazda',
            }),
        canAccess: canAccessFirstLessonPlanning,
    },
    {
        key: 'proposals',
        value: 'propozycje',
        label: 'Propozycje',
        icon: UserCog,
        href: (schoolUuid) =>
            schoolRoutes.operationsTab.format({
                schoolUuid,
                tab: 'propozycje',
            }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'lessonSettlements',
        value: 'rozliczenia',
        label: 'Rozliczenia jazd',
        icon: BookOpenCheck,
        href: (schoolUuid) =>
            schoolRoutes.operationsTab.format({
                schoolUuid,
                tab: 'rozliczenia',
            }),
        canAccess: canAccessLessonSettlements,
    },
];

export const getAccessibleSchoolAreas = (permissions: WorkPermissions) =>
    schoolAreaDefinitions.filter((area) => area.canAccess(permissions));

export const getAccessibleOperationTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolOperationTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

export const getAccessibleStudentTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolStudentTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

export const canAccessOperationTab = (
    permissions: WorkPermissions,
    tab: SchoolOperationTabKey,
): boolean =>
    Boolean(
        schoolOperationTabDefinitions.find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );


export const canAccessStudentTab = (
    permissions: WorkPermissions,
    tab: SchoolStudentTabKey,
): boolean =>
    Boolean(
        schoolStudentTabDefinitions.find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );
