import {
    BookOpen,
    BookOpenCheck,
    CalendarDays,
    CalendarRange,
    ClipboardCheck,
    ClipboardList,
    Clock,
    CreditCard,
    FileStack,
    FileText,
    FileWarning,
    GraduationCap,
    History,
    Inbox,
    Landmark,
    MessageSquareText,
    Tags,
    UserCog,
    UserRoundCog,
    Users,
    WalletCards,
} from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { schoolRoutes } from '@/lib/routes';

import {
    canAccessFinanceArea,
    canAccessFirstLessonPlanning,
    canAccessLessonArea,
    canAccessLessonSettlements,
    canAccessOperationsOverview,
    canAccessOutstandingDocs,
    canAccessSchoolPricing,
    canAccessSchoolWideDocuments,
    canAccessStudentDocuments,
    canAccessStudentExams,
    canAccessStudentList,
    canAccessStudentOperations,
} from './school-area-navigation-access';
import type {
    SchoolFinanceTabDefinition,
    SchoolLessonTabDefinition,
    SchoolOperationTabDefinition,
    SchoolStudentTabDefinition,
} from './school-area-navigation-types';

export const schoolLessonTabDefinitions: SchoolLessonTabDefinition[] = [
    {
        key: 'overview',
        value: '',
        label: 'Przegląd',
        icon: ClipboardList,
        href: (schoolSlug) => schoolRoutes.lessons.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessLessonArea,
    },
    {
        key: 'upcoming',
        value: 'nadchodzace',
        label: 'Nadchodzące',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.lessonTab.format({ schoolSlug, tab: 'nadchodzace' }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'calendar',
        value: 'kalendarz',
        label: 'Kalendarz',
        icon: CalendarRange,
        href: (schoolSlug) =>
            schoolRoutes.lessonCalendar.format({ schoolSlug }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'settlements',
        value: 'rozliczenia',
        // Past lessons awaiting their outcome; "rozliczenie" is reserved for money.
        label: 'Jazdy do potwierdzenia',
        icon: BookOpenCheck,
        href: (schoolSlug) =>
            schoolRoutes.lessonTab.format({ schoolSlug, tab: 'rozliczenia' }),
        canAccess: canAccessLessonSettlements,
    },
    {
        key: 'history',
        value: 'przeszle',
        label: 'Historia',
        icon: History,
        href: (schoolSlug) =>
            schoolRoutes.lessonTab.format({ schoolSlug, tab: 'przeszle' }),
        canAccess: canAccessLessonArea,
    },
    {
        key: 'outstandingDocs',
        value: 'do-uzupelnienia',
        label: 'Do uzupełnienia',
        icon: FileWarning,
        href: (schoolSlug) =>
            schoolRoutes.lessonTab.format({
                schoolSlug,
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
        href: (schoolSlug) => schoolRoutes.students.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessStudentList,
    },
    {
        key: 'waitingInstructor',
        value: 'oczekujacy',
        label: 'Kolejka do instruktora',
        icon: Clock,
        href: (schoolSlug) =>
            schoolRoutes.studentsWaitingInstructor.format({ schoolSlug }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'theory',
        value: 'teoria',
        label: 'Teoria',
        icon: GraduationCap,
        href: (schoolSlug) => schoolRoutes.studentTheory.format({ schoolSlug }),
        canAccess: canAccessStudentList,
    },
    {
        key: 'documents',
        value: 'dokumenty',
        label: 'Dokumenty',
        icon: FileText,
        href: (schoolSlug) => schoolRoutes.documents.format({ schoolSlug }),
        canAccess: canAccessStudentDocuments,
    },
    {
        key: 'exams',
        value: 'egzaminy',
        label: 'Egzaminy',
        icon: ClipboardCheck,
        href: (schoolSlug) => schoolRoutes.exams.format({ schoolSlug }),
        canAccess: canAccessStudentExams,
    },
    {
        key: 'export',
        value: 'eksport',
        label: 'Eksport',
        icon: FileStack,
        href: (schoolSlug) =>
            schoolRoutes.documentExport.format({ schoolSlug }),
        canAccess: canAccessStudentList,
    },
];

export const schoolFinanceTabDefinitions: SchoolFinanceTabDefinition[] = [
    {
        key: 'overview',
        value: '',
        label: 'Przegląd',
        icon: WalletCards,
        href: (schoolSlug) => schoolRoutes.finances.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'payments',
        value: 'platnosci',
        label: 'Płatności',
        icon: CreditCard,
        href: (schoolSlug) =>
            schoolRoutes.financesTab.format({
                schoolSlug,
                tab: 'platnosci',
            }),
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'settlements',
        value: 'rozliczenia',
        // Three different things were called "rozliczenia". This one
        // is money moving from Drively to the school; the label says so.
        label: `Wypłaty z ${BRAND_NAME}`,
        icon: Landmark,
        href: (schoolSlug) =>
            schoolRoutes.financesTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            }),
        canAccess: canAccessFinanceArea,
    },
    {
        key: 'instructorPayouts',
        value: 'instruktorzy',
        label: 'Wypłaty instruktorów',
        icon: UserRoundCog,
        href: (schoolSlug) =>
            schoolRoutes.financesTab.format({
                schoolSlug,
                tab: 'instruktorzy',
            }),
        canAccess: canAccessFinanceArea,
    },
    // A tab bar inside a tab bar cost two clicks to reach a price list and read
    // as two navigations for one decision, so these three stand next to their
    // siblings.
    {
        key: 'pricing',
        value: 'cennik',
        label: 'Cennik kursów',
        icon: GraduationCap,
        href: (schoolSlug) => schoolRoutes.pricing.format({ schoolSlug }),
        canAccess: canAccessSchoolPricing,
    },
    {
        key: 'services',
        value: 'uslugi',
        label: 'Usługi',
        icon: Tags,
        href: (schoolSlug) => schoolRoutes.services.format({ schoolSlug }),
        canAccess: canAccessSchoolPricing,
    },
    {
        key: 'serviceOrders',
        value: 'zamowienia',
        label: 'Zamówienia',
        icon: ClipboardList,
        href: (schoolSlug) => schoolRoutes.serviceOrders.format({ schoolSlug }),
        canAccess: canAccessFinanceArea,
    },
];

export const schoolOperationTabDefinitions: SchoolOperationTabDefinition[] = [
    {
        key: 'todo',
        value: '',
        label: 'Do zrobienia',
        icon: ClipboardList,
        href: (schoolSlug) => schoolRoutes.operations.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessOperationsOverview,
    },
    {
        key: 'inbox',
        value: 'skrzynka',
        label: 'Skrzynka',
        icon: Inbox,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({ schoolSlug, tab: 'skrzynka' }),
        canAccess: canAccessOperationsOverview,
    },
    {
        key: 'authorityReports',
        value: 'zgloszenia',
        label: 'Zgłoszenia',
        icon: FileText,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'zgloszenia',
            }),
        canAccess: canAccessSchoolWideDocuments,
    },
    {
        key: 'studentLeads',
        value: 'zapytania',
        label: 'Zapytania',
        icon: MessageSquareText,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'zapytania',
            }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'officeTasks',
        value: 'zadania',
        label: 'Zadania biura',
        icon: ClipboardList,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({ schoolSlug, tab: 'zadania' }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'trainingRegister',
        value: 'ksiazka-ewidencji',
        label: 'Książka ewidencji',
        icon: BookOpen,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'ksiazka-ewidencji',
            }),
        canAccess: canAccessSchoolWideDocuments,
    },
    {
        key: 'queue',
        value: 'kolejka',
        label: 'Kolejka',
        icon: Users,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({ schoolSlug, tab: 'kolejka' }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'firstLesson',
        value: 'pierwsza-jazda',
        label: 'Pierwsza jazda',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'pierwsza-jazda',
            }),
        canAccess: canAccessFirstLessonPlanning,
    },
    {
        key: 'proposals',
        value: 'propozycje',
        label: 'Propozycje instruktora',
        icon: UserCog,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'propozycje',
            }),
        canAccess: canAccessStudentOperations,
    },
    {
        key: 'lessonSettlements',
        value: 'rozliczenia',
        // Confirming a lesson took place, not money: the owner's wording of 2026-10-08.
        label: 'Jazdy do potwierdzenia',
        icon: BookOpenCheck,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            }),
        canAccess: canAccessLessonSettlements,
    },
];
