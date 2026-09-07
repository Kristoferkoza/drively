import {
    BookOpen,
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
    FileStack,
    FileText,
    FileWarning,
    Gauge,
    GraduationCap,
    History,
    Image as ImageIcon,
    Inbox,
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
    UserRoundCog,
    Users,
    WalletCards,
    Wrench,
} from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { schoolRoutes } from '@/lib/routes';

import {
    canAccessFinanceArea,
    canAccessFirstLessonPlanning,
    canAccessLessonArea,
    canAccessLessonSettlements,
    canAccessMyAvailability,
    canAccessOperationsHub,
    canAccessOutstandingDocs,
    canAccessPendingStaffRequests,
    canAccessQualityArea,
    canAccessSchoolCalendar,
    canAccessSchoolPricing,
    canAccessSchoolProfileArea,
    canAccessSchoolSettings,
    canAccessSchoolWideDocuments,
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
// reaches the module all come from the payload, adding a module is an entry in
// apps/schools/modules.py plus one line here for the route.
export const schoolAreaPresentation: Record<
    SchoolAreaKey,
    SchoolAreaPresentation
> = {
    school: {
        icon: Building2,
        href: (schoolSlug, policy) =>
            getDefaultSchoolProfileAreaHref(schoolSlug, policy),
    },
    operations: {
        icon: ClipboardList,
        href: (schoolSlug) => schoolRoutes.operations.format({ schoolSlug }),
    },
    lessons: {
        icon: CalendarDays,
        href: (schoolSlug) => schoolRoutes.lessons.format({ schoolSlug }),
    },
    students: { icon: Users, href: getDefaultStudentAreaHref },
    messages: {
        icon: MessageCircle,
        href: (schoolSlug) => schoolRoutes.messages.format({ schoolSlug }),
    },
    staff: {
        icon: UserCog,
        href: (schoolSlug) => schoolRoutes.staff.format({ schoolSlug }),
    },
    vehicles: {
        icon: CarFront,
        href: (schoolSlug) => schoolRoutes.vehicles.format({ schoolSlug }),
    },
    finances: { icon: WalletCards, href: getDefaultFinanceAreaHref },
    quality: {
        icon: Star,
        href: (schoolSlug) => schoolRoutes.reviews.format({ schoolSlug }),
    },
    analytics: {
        icon: ChartColumn,
        href: (schoolSlug) => schoolRoutes.analytics.format({ schoolSlug }),
    },
};

export const schoolProfileTabDefinitions: SchoolProfileTabDefinition[] = [
    {
        key: 'data',
        value: 'dane',
        label: 'Dane szkoły',
        icon: FileText,
        href: (schoolSlug) => schoolRoutes.schoolData.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'media',
        value: 'zdjecia',
        label: 'Logo i zdjęcia',
        icon: ImageIcon,
        href: (schoolSlug) => schoolRoutes.schoolMedia.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'workingHours',
        value: 'godziny-pracy',
        label: 'Godziny pracy',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.schoolWorkingHours.format({ schoolSlug }),
        canAccess: canAccessSchoolWorkingHours,
    },
    {
        key: 'branches',
        value: 'oddzialy',
        label: 'Oddziały',
        icon: Building2,
        href: (schoolSlug) =>
            schoolRoutes.schoolBranches.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'organization',
        value: 'organizacja',
        label: 'Organizacja',
        icon: Building2,
        href: (schoolSlug) =>
            schoolRoutes.schoolOrganization.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'preferences',
        value: 'preferencje',
        label: 'Preferencje',
        icon: SlidersHorizontal,
        href: (schoolSlug) =>
            schoolRoutes.schoolPreferences.format({ schoolSlug }),
        canAccess: canAccessSchoolSettings,
    },
    {
        key: 'calendar',
        value: 'kalendarz',
        label: 'Kalendarz',
        icon: CalendarRange,
        href: (schoolSlug) =>
            schoolRoutes.schoolCalendar.format({ schoolSlug }),
        canAccess: canAccessSchoolCalendar,
    },
    {
        key: 'announcements',
        value: 'ogloszenia',
        label: 'Ogłoszenia',
        icon: Megaphone,
        href: (schoolSlug) => schoolRoutes.announcements.format({ schoolSlug }),
        canAccess: canAccessSchoolProfileArea,
    },
    {
        key: 'mySchedule',
        value: 'moj-grafik',
        label: 'Grafik i dostępność',
        icon: Clock,
        href: (schoolSlug) => schoolRoutes.mySchedule.format({ schoolSlug }),
        canAccess: canAccessMyAvailability,
    },
];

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
        // L26-FIN-04: lessons waiting to be settled, not money.
        label: 'Jazdy do rozliczenia',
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
        canAccess: canAccessWaitingInstructorQueue,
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

export const schoolStaffTabDefinitions: SchoolStaffTabDefinition[] = [
    {
        key: 'team',
        value: '',
        label: 'Zespół',
        icon: UserCog,
        href: (schoolSlug) => schoolRoutes.staff.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessStaffArea,
    },
    {
        key: 'requests',
        value: 'oczekujacy',
        label: 'Zgłoszenia',
        icon: UserPlus,
        href: (schoolSlug) => schoolRoutes.staffRequests.format({ schoolSlug }),
        canAccess: canAccessPendingStaffRequests,
    },
    {
        key: 'workload',
        value: 'obciazenie',
        label: 'Obciążenie',
        icon: Gauge,
        href: (schoolSlug) => schoolRoutes.staffWorkload.format({ schoolSlug }),
        canAccess: canAccessStaffArea,
    },
];

export const schoolVehicleTabDefinitions: SchoolVehicleTabDefinition[] = [
    {
        key: 'fleet',
        value: '',
        label: 'Flota',
        icon: CarFront,
        href: (schoolSlug) => schoolRoutes.vehicles.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'availability',
        value: 'dostepnosc',
        label: 'Dostępność',
        icon: CalendarDays,
        href: (schoolSlug) =>
            schoolRoutes.vehiclesTab.format({
                schoolSlug,
                tab: 'dostepnosc',
            }),
        canAccess: canAccessVehicleArea,
    },
    {
        key: 'service',
        value: 'serwis',
        label: 'Serwis',
        icon: Wrench,
        href: (schoolSlug) =>
            schoolRoutes.vehiclesTab.format({ schoolSlug, tab: 'serwis' }),
        canAccess: canAccessVehicleArea,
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
        // L26-FIN-04: three different things were called "rozliczenia". This one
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
    // L26-FIN-05: what a school sells used to hide behind an "Oferta" tab that
    // held nothing but three links to these three screens. A tab bar inside a
    // tab bar costs two clicks to reach a price list and reads as two
    // navigations for one decision, so the three stand next to their siblings.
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

export const schoolQualityTabDefinitions: SchoolQualityTabDefinition[] = [
    {
        key: 'reviews',
        value: '',
        label: 'Opinie',
        icon: MessageSquareText,
        href: (schoolSlug) => schoolRoutes.reviews.format({ schoolSlug }),
        exact: true,
        canAccess: canAccessQualityArea,
    },
    {
        key: 'passRate',
        value: 'zdawalnosc',
        label: 'Zdawalność',
        icon: Percent,
        href: (schoolSlug) =>
            schoolRoutes.reviewsTab.format({ schoolSlug, tab: 'zdawalnosc' }),
        canAccess: canAccessQualityArea,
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
        canAccess: canAccessOperationsHub,
    },
    {
        key: 'inbox',
        value: 'skrzynka',
        label: 'Skrzynka',
        icon: Inbox,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({ schoolSlug, tab: 'skrzynka' }),
        canAccess: canAccessOperationsHub,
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
        label: 'Propozycje',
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
        label: 'Rozliczenia jazd',
        icon: BookOpenCheck,
        href: (schoolSlug) =>
            schoolRoutes.operationsTab.format({
                schoolSlug,
                tab: 'rozliczenia',
            }),
        canAccess: canAccessLessonSettlements,
    },
];
