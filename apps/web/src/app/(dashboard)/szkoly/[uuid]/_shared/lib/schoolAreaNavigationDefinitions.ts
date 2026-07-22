import {
    BookOpenCheck,
    Building2,
    CalendarDays,
    CalendarRange,
    CarFront,
    ChartColumn,
    ClipboardCheck,
    ClipboardList,
    Clock,
    CreditCard,
    FileText,
    FileWarning,
    Gauge,
    History,
    Landmark,
    Megaphone,
    MessageCircle,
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
} from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import {
    canAccessFinanceArea,
    canAccessFinanceOffer,
    canAccessFirstLessonPlanning,
    canAccessLessonArea,
    canAccessLessonSettlements,
    canAccessMyAvailability,
    canAccessOperationsHub,
    canAccessOutstandingDocs,
    canAccessPendingStaffRequests,
    canAccessQualityArea,
    canAccessSchoolCalendar,
    canAccessSchoolProfileArea,
    canAccessSchoolSettings,
    canAccessSchoolWorkingHours,
    canAccessStaffArea,
    canAccessStudentDocuments,
    canAccessStudentExams,
    canAccessStudentList,
    canAccessStudentOperations,
    canAccessVehicleArea,
    canAccessWaitingInstructorQueue,
    getDefaultFinanceAreaHref,
    getDefaultSchoolProfileAreaHref,
    getDefaultStudentAreaHref,
} from './schoolAreaNavigationAccess';
import type {
    SchoolAreaKey,
    SchoolAreaPresentation,
    SchoolFinanceTabDefinition,
    SchoolLessonTabDefinition,
    SchoolOperationTabDefinition,
    SchoolProfileTabDefinition,
    SchoolQualityTabDefinition,
    SchoolStaffTabDefinition,
    SchoolStudentTabDefinition,
    SchoolVehicleTabDefinition,
} from './schoolAreaNavigationTypes';

// Web presentation for the modules the backend registry emits (SHELL-01): the
// icon component and where the tile points. Label, description, order and who
// reaches the module all come from the payload — adding a module is an entry in
// apps/schools/modules.py plus one line here for the route.
export const schoolAreaPresentation: Record<
    SchoolAreaKey,
    SchoolAreaPresentation
> = {
    school: {
        icon: Building2,
        href: (schoolUuid, policy) =>
            getDefaultSchoolProfileAreaHref(schoolUuid, policy),
    },
    operations: {
        icon: ClipboardList,
        href: (schoolUuid) => schoolRoutes.operations.format({ schoolUuid }),
    },
    lessons: {
        icon: CalendarDays,
        href: (schoolUuid) => schoolRoutes.lessons.format({ schoolUuid }),
    },
    students: { icon: Users, href: getDefaultStudentAreaHref },
    messages: {
        icon: MessageCircle,
        href: (schoolUuid) => schoolRoutes.messages.format({ schoolUuid }),
    },
    staff: {
        icon: UserCog,
        href: (schoolUuid) => schoolRoutes.staff.format({ schoolUuid }),
    },
    vehicles: {
        icon: CarFront,
        href: (schoolUuid) => schoolRoutes.vehicles.format({ schoolUuid }),
    },
    finances: { icon: WalletCards, href: getDefaultFinanceAreaHref },
    quality: {
        icon: Star,
        href: (schoolUuid) => schoolRoutes.reviews.format({ schoolUuid }),
    },
    analytics: {
        icon: ChartColumn,
        href: (schoolUuid) => schoolRoutes.analytics.format({ schoolUuid }),
    },
};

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
        key: 'branches',
        value: 'oddzialy',
        label: 'Oddziały',
        icon: Building2,
        href: (schoolUuid) =>
            schoolRoutes.schoolBranches.format({ schoolUuid }),
        canAccess: canAccessSchoolSettings,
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
        href: (schoolUuid) =>
            schoolRoutes.schoolCalendar.format({ schoolUuid }),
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
        label: 'Grafik i dostępność',
        icon: Clock,
        href: (schoolUuid) => schoolRoutes.mySchedule.format({ schoolUuid }),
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
        key: 'calendar',
        value: 'kalendarz',
        label: 'Kalendarz',
        icon: CalendarRange,
        href: (schoolUuid) =>
            schoolRoutes.lessonCalendar.format({ schoolUuid }),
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
    {
        key: 'outstandingDocs',
        value: 'do-uzupelnienia',
        label: 'Do uzupełnienia',
        icon: FileWarning,
        href: (schoolUuid) =>
            schoolRoutes.lessonTab.format({
                schoolUuid,
                tab: 'do-uzupelnienia',
            }),
        canAccess: canAccessOutstandingDocs,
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
    {
        key: 'workload',
        value: 'obciazenie',
        label: 'Obciążenie',
        icon: Gauge,
        href: (schoolUuid) => schoolRoutes.staffWorkload.format({ schoolUuid }),
        canAccess: canAccessStaffArea,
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
        canAccess: canAccessOperationsHub,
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
