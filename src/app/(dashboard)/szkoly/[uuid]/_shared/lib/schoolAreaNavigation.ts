import {
    BookOpenCheck,
    Building2,
    CalendarDays,
    CalendarRange,
    CalendarOff,
    CalendarPlus,
    CarFront,
    ClipboardCheck,
    ClipboardList,
    Clock,
    CreditCard,
    FileText,
    History,
    Landmark,
    Megaphone,
    MessageSquareText,
    Percent,
    SlidersHorizontal,
    Star,
    Tags,
    UserCog,
    UserPlus,
    Users,
    WalletCards,
    Wrench,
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

export type SchoolProfileTabKey =
    | 'data'
    | 'workingHours'
    | 'organization'
    | 'preferences'
    | 'calendar'
    | 'announcements'
    | 'mySchedule'
    | 'vacations'
    | 'extraAvailability';

export type SchoolOperationTabKey =
    | 'todo'
    | 'queue'
    | 'firstLesson'
    | 'proposals'
    | 'lessonSettlements';

export type SchoolLessonTabKey =
    | 'overview'
    | 'upcoming'
    | 'today'
    | 'tomorrow'
    | 'settlements'
    | 'history';

export type SchoolStudentTabKey =
    | 'active'
    | 'waitingInstructor'
    | 'documents'
    | 'exams';
export type SchoolStaffTabKey = 'team' | 'requests';
export type SchoolVehicleTabKey = 'fleet' | 'availability' | 'service';
export type SchoolFinanceTabKey =
    | 'overview'
    | 'payments'
    | 'settlements'
    | 'offer';
export type SchoolQualityTabKey = 'reviews' | 'pending' | 'passRate';

export interface SchoolAreaDefinition {
    key: SchoolAreaKey;
    title: string;
    description: string;
    icon: LucideIcon;
    href: (schoolUuid: string, permissions: WorkPermissions) => string;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolProfileTabDefinition {
    key: SchoolProfileTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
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

export interface SchoolLessonTabDefinition {
    key: SchoolLessonTabKey;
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

export interface SchoolStaffTabDefinition {
    key: SchoolStaffTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolVehicleTabDefinition {
    key: SchoolVehicleTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolFinanceTabDefinition {
    key: SchoolFinanceTabKey;
    value: string;
    label: string;
    icon: LucideIcon;
    href: (schoolUuid: string) => string;
    exact?: boolean;
    canAccess: (permissions: WorkPermissions) => boolean;
}

export interface SchoolQualityTabDefinition {
    key: SchoolQualityTabKey;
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

export const canAccessSchoolProfileArea = () => true;

export const canAccessSchoolSettings = (permissions: WorkPermissions) =>
    permissions.canViewSchoolSettings || permissions.canEditSchoolSettings;

export const canAccessSchoolWorkingHours = (permissions: WorkPermissions) =>
    permissions.canManageAvailability;

export const canAccessMyAvailability = (permissions: WorkPermissions) =>
    permissions.canTeachLessons || permissions.canManageAvailability;

export const canAccessSchoolCalendar = (permissions: WorkPermissions) =>
    canAccessMyAvailability(permissions) ||
    canAccessLessonArea(permissions) ||
    canAccessStaffArea(permissions);

export const canAccessStudentList = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'students');

export const canAccessStudentDocuments = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'documents');

export const canAccessStudentExams = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'exams');

export const canAccessStudentArea = (permissions: WorkPermissions) =>
    canAccessStudentList(permissions) ||
    canAccessStudentDocuments(permissions) ||
    canAccessStudentExams(permissions);

export const canAccessLessonArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'lessons');

export const canAccessStaffArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'staff');

export const canAccessVehicleArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'vehicles');

export const canAccessFinanceArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'finances');

export const canAccessQualityArea = (permissions: WorkPermissions) =>
    canAccessSchoolSection(permissions, 'reviews');

export const canAccessFinanceOffer = (permissions: WorkPermissions) =>
    canAccessFinanceArea(permissions) ||
    canAccessSchoolSection(permissions, 'pricing');

const getDefaultFinanceAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessFinanceArea(permissions)) {
        return schoolRoutes.finances.format({ schoolUuid });
    }

    if (canAccessFinanceOffer(permissions)) {
        return schoolRoutes.financeOffer.format({ schoolUuid });
    }

    return schoolRoutes.finances.format({ schoolUuid });
};

export const getDefaultSchoolProfileAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessSchoolSettings(permissions)) {
        return schoolRoutes.schoolData.format({ schoolUuid });
    }

    if (canAccessSchoolWorkingHours(permissions)) {
        return schoolRoutes.schoolWorkingHours.format({ schoolUuid });
    }

    if (canAccessSchoolCalendar(permissions)) {
        return schoolRoutes.schoolCalendar.format({ schoolUuid });
    }

    if (canAccessMyAvailability(permissions)) {
        return schoolRoutes.mySchedule.format({ schoolUuid });
    }

    return schoolRoutes.announcements.format({ schoolUuid });
};

export const canAccessPendingStaffRequests = (permissions: WorkPermissions) =>
    permissions.canManageStaff || permissions.canManageStaffPermissions;

export const canAccessWaitingInstructorQueue = (permissions: WorkPermissions) =>
    canAccessStudentList(permissions) && permissions.canManageStudents;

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

const getDefaultStudentAreaHref = (
    schoolUuid: string,
    permissions: WorkPermissions,
) => {
    if (canAccessStudentList(permissions)) {
        return schoolRoutes.students.format({ schoolUuid });
    }

    if (canAccessStudentDocuments(permissions)) {
        return schoolRoutes.documents.format({ schoolUuid });
    }

    if (canAccessStudentExams(permissions)) {
        return schoolRoutes.exams.format({ schoolUuid });
    }

    return schoolRoutes.students.format({ schoolUuid });
};

export const schoolAreaDefinitions: SchoolAreaDefinition[] = [
    {
        key: 'school',
        title: 'Szkoła',
        description: 'Dane szkoły, godziny pracy, ogłoszenia i grafiki',
        icon: Building2,
        href: (schoolUuid, permissions) =>
            getDefaultSchoolProfileAreaHref(schoolUuid, permissions),
        canAccess: canAccessSchoolProfileArea,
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
        canAccess: canAccessLessonArea,
    },
    {
        key: 'students',
        title: 'Kursanci',
        description: 'Lista, postęp, dokumenty i egzaminy kursantów',
        icon: Users,
        href: getDefaultStudentAreaHref,
        canAccess: canAccessStudentArea,
    },
    {
        key: 'staff',
        title: 'Instruktorzy',
        description: 'Zespół, dostępność i obłożenie instruktorów',
        icon: UserCog,
        href: (schoolUuid) => schoolRoutes.staff.format({ schoolUuid }),
        canAccess: canAccessStaffArea,
    },
    {
        key: 'vehicles',
        title: 'Pojazdy',
        description: 'Flota, dostępność i status pojazdów',
        icon: CarFront,
        href: (schoolUuid) => schoolRoutes.vehicles.format({ schoolUuid }),
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'finances',
        title: 'Finanse',
        description: 'Wpłaty, rozliczenia, oferta i ceny',
        icon: WalletCards,
        href: getDefaultFinanceAreaHref,
        canAccess: canAccessFinanceOffer,
    },
    {
        key: 'quality',
        title: 'Opinie i jakość',
        description: 'Opinie, zdawalność i jakość obsługi',
        icon: Star,
        href: (schoolUuid) => schoolRoutes.reviews.format({ schoolUuid }),
        canAccess: canAccessQualityArea,
    },
];

export const schoolProfileTabDefinitions: SchoolProfileTabDefinition[] = [
    {
        key: 'data',
        value: 'dane',
        label: 'Dane szkoły',
        icon: FileText,
        href: (schoolUuid) => schoolRoutes.schoolData.format({ schoolUuid }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'workingHours',
        value: 'godziny-pracy',
        label: 'Godziny pracy',
        icon: CalendarDays,
        href: (schoolUuid) =>
            schoolRoutes.schoolWorkingHours.format({ schoolUuid }),
        canAccess: canAccessSchoolWorkingHours,
    },
    {
        key: 'organization',
        value: 'organizacja',
        label: 'Organizacja',
        icon: Building2,
        href: (schoolUuid) =>
            schoolRoutes.schoolOrganization.format({ schoolUuid }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'preferences',
        value: 'preferencje',
        label: 'Preferencje',
        icon: SlidersHorizontal,
        href: (schoolUuid) =>
            schoolRoutes.schoolPreferences.format({ schoolUuid }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'calendar',
        value: 'kalendarz',
        label: 'Kalendarz',
        icon: CalendarRange,
        href: (schoolUuid) => schoolRoutes.schoolCalendar.format({ schoolUuid }),
        canAccess: canAccessSchoolCalendar,
    },
    {
        key: 'announcements',
        value: 'ogloszenia',
        label: 'Ogłoszenia',
        icon: Megaphone,
        href: (schoolUuid) => schoolRoutes.announcements.format({ schoolUuid }),
        canAccess: canAccessSchoolProfileArea,
    },
    {
        key: 'mySchedule',
        value: 'moj-grafik',
        label: 'Mój grafik',
        icon: Clock,
        href: (schoolUuid) => schoolRoutes.mySchedule.format({ schoolUuid }),
        canAccess: canAccessMyAvailability,
    },
    {
        key: 'vacations',
        value: 'urlopy',
        label: 'Urlopy',
        icon: CalendarOff,
        href: (schoolUuid) => schoolRoutes.vacations.format({ schoolUuid }),
        canAccess: canAccessMyAvailability,
    },
    {
        key: 'extraAvailability',
        value: 'dodatkowa-dostepnosc',
        label: 'Dod. dostępność',
        icon: CalendarPlus,
        href: (schoolUuid) =>
            schoolRoutes.extraAvailability.format({ schoolUuid }),
        canAccess: canAccessMyAvailability,
    },
];

export const schoolLessonTabDefinitions: SchoolLessonTabDefinition[] = [
    {
        key: 'overview',
        value: '',
        label: 'Przegląd',
        icon: ClipboardList,
        href: (schoolUuid) => schoolRoutes.lessons.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessLessonArea,
    },
    {
        key: 'upcoming',
        value: 'nadchodzace',
        label: 'Nadchodzące',
        icon: CalendarDays,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({ schoolUuid, tab: 'nadchodzace' }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'today',
        value: 'dzisiaj',
        label: 'Dzisiaj',
        icon: Clock,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({ schoolUuid, tab: 'dzisiaj' }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'tomorrow',
        value: 'jutro',
        label: 'Jutro',
        icon: CalendarDays,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({ schoolUuid, tab: 'jutro' }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'settlements',
        value: 'rozliczenia',
        label: 'Do rozliczenia',
        icon: BookOpenCheck,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({ schoolUuid, tab: 'rozliczenia' }),
        canAccess: canAccessLessonSettlements,
    },
    {
        key: 'history',
        value: 'przeszle',
        label: 'Historia',
        icon: History,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({ schoolUuid, tab: 'przeszle' }),
        canAccess: canAccessLessonArea,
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
        canAccess: canAccessStudentList,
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
    {
        key: 'documents',
        value: 'dokumenty',
        label: 'Dokumenty',
        icon: FileText,
        href: (schoolUuid) => schoolRoutes.documents.format({ schoolUuid }),
        canAccess: canAccessStudentDocuments,
    },
    {
        key: 'exams',
        value: 'egzaminy',
        label: 'Egzaminy',
        icon: ClipboardCheck,
        href: (schoolUuid) => schoolRoutes.exams.format({ schoolUuid }),
        canAccess: canAccessStudentExams,
    },
];

export const schoolStaffTabDefinitions: SchoolStaffTabDefinition[] = [
    {
        key: 'team',
        value: '',
        label: 'Zespół',
        icon: UserCog,
        href: (schoolUuid) => schoolRoutes.staff.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessStaffArea,
    },
    {
        key: 'requests',
        value: 'oczekujacy',
        label: 'Zgłoszenia',
        icon: UserPlus,
        href: (schoolUuid) => schoolRoutes.staffRequests.format({ schoolUuid }),
        canAccess: canAccessPendingStaffRequests,
    },
];

export const schoolVehicleTabDefinitions: SchoolVehicleTabDefinition[] = [
    {
        key: 'fleet',
        value: '',
        label: 'Flota',
        icon: CarFront,
        href: (schoolUuid) => schoolRoutes.vehicles.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'availability',
        value: 'dostepnosc',
        label: 'Dostępność',
        icon: CalendarDays,
        href: (schoolUuid) =>
            schoolRoutes.vehiclesTab.format({
                schoolUuid,
                tab: 'dostepnosc',
            }),
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'service',
        value: 'serwis',
        label: 'Serwis',
        icon: Wrench,
        href: (schoolUuid) =>
            schoolRoutes.vehiclesTab.format({ schoolUuid, tab: 'serwis' }),
        canAccess: canAccessVehicleArea,
    },
];

export const schoolFinanceTabDefinitions: SchoolFinanceTabDefinition[] = [
    {
        key: 'overview',
        value: '',
        label: 'Przegląd',
        icon: WalletCards,
        href: (schoolUuid) => schoolRoutes.finances.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'payments',
        value: 'platnosci',
        label: 'Płatności',
        icon: CreditCard,
        href: (schoolUuid) =>
            schoolRoutes.financesTab.format({
                schoolUuid,
                tab: 'platnosci',
            }),
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'settlements',
        value: 'rozliczenia',
        label: 'Rozliczenia',
        icon: Landmark,
        href: (schoolUuid) =>
            schoolRoutes.financesTab.format({
                schoolUuid,
                tab: 'rozliczenia',
            }),
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'offer',
        value: 'oferta',
        label: 'Oferta',
        icon: Tags,
        href: (schoolUuid) => schoolRoutes.financeOffer.format({ schoolUuid }),
        canAccess: canAccessFinanceOffer,
    },
];

export const schoolQualityTabDefinitions: SchoolQualityTabDefinition[] = [
    {
        key: 'reviews',
        value: '',
        label: 'Opinie',
        icon: MessageSquareText,
        href: (schoolUuid) => schoolRoutes.reviews.format({ schoolUuid }),
        exact: true,
        canAccess: canAccessQualityArea,
    },
    {
        key: 'pending',
        value: 'do-obslugi',
        label: 'Do obsługi',
        icon: Clock,
        href: (schoolUuid) =>
            schoolRoutes.reviewsTab.format({ schoolUuid, tab: 'do-obslugi' }),
        canAccess: canAccessQualityArea,
    },
    {
        key: 'passRate',
        value: 'zdawalnosc',
        label: 'Zdawalność',
        icon: Percent,
        href: (schoolUuid) =>
            schoolRoutes.reviewsTab.format({ schoolUuid, tab: 'zdawalnosc' }),
        canAccess: canAccessQualityArea,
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

export const getAccessibleSchoolProfileTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolProfileTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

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

export const getAccessibleLessonTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolLessonTabDefinitions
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

export const getAccessibleStaffTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolStaffTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

export const getAccessibleVehicleTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolVehicleTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

export const getAccessibleFinanceTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolFinanceTabDefinitions
        .filter((tab) => tab.canAccess(permissions))
        .map((tab) => ({
            value: tab.value,
            label: tab.label,
            icon: tab.icon,
            href: tab.href(schoolUuid),
            exact: tab.exact,
        }));

export const getAccessibleQualityTabs = (
    schoolUuid: string,
    permissions: WorkPermissions,
): TabOption[] =>
    schoolQualityTabDefinitions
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
        schoolOperationTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessLessonTab = (
    permissions: WorkPermissions,
    tab: SchoolLessonTabKey,
): boolean =>
    Boolean(
        schoolLessonTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessStudentTab = (
    permissions: WorkPermissions,
    tab: SchoolStudentTabKey,
): boolean =>
    Boolean(
        schoolStudentTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessStaffTab = (
    permissions: WorkPermissions,
    tab: SchoolStaffTabKey,
): boolean =>
    Boolean(
        schoolStaffTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessVehicleTab = (
    permissions: WorkPermissions,
    tab: SchoolVehicleTabKey,
): boolean =>
    Boolean(
        schoolVehicleTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessFinanceTab = (
    permissions: WorkPermissions,
    tab: SchoolFinanceTabKey,
): boolean =>
    Boolean(
        schoolFinanceTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );

export const canAccessQualityTab = (
    permissions: WorkPermissions,
    tab: SchoolQualityTabKey,
): boolean =>
    Boolean(
        schoolQualityTabDefinitions
            .find((definition) => definition.key === tab)
            ?.canAccess(permissions),
    );
