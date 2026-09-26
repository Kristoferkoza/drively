import { BRAND_NAME } from '@/lib/brand';
import {
    getPermissionLabel,
    type CapabilityName,
    type PermissionKey,
} from '@/lib/work-permissions';

// What a person is told when a section is outside their role. The permission name
// is read from `PERMISSION_META`, never retyped, so the sentence names the switch
// the owner sees. Titles are written out: Polish will not template one verb.
// A reason never names the office as the one running a section: the reader
// may be the office, and would be told to ask themselves.

interface AreaDenial {
    title: string;
    /** Why the section is restricted; the permission sentence is appended. */
    reason: string;
    /** Whose label to name. Several keys mean any one of them opens the section. */
    ask: PermissionKey[];
}

/** Exported for the test that pins the "several keys" join grammar (no live entry has 3+ keys any more). */
export const formatAskSentence = (keys: PermissionKey[]) => {
    const labels = keys.map((key) => `„${getPermissionLabel(key)}”`);
    if (labels.length === 1)
        return `Poproś właściciela o uprawnienie ${labels[0]}.`;
    const last = labels[labels.length - 1];
    const rest = labels.slice(0, -1).join(', ');
    return `Poproś właściciela o jedno z uprawnień: ${rest} lub ${last}.`;
};

// Said by every refusal that turns on the data scope rather than a switch.
const SCOPE_OWNER = 'Zakres danych ustawia właściciel szkoły.';
const PAYOUTS_NEED_SCHOOL_SCOPE =
    'Konto rozliczeniowe u operatora płatności zna szkołę, a nie jej oddziały, więc te kwoty wymagają zakresu całej szkoły.';

const DENIALS = new Map<string, AreaDenial>([
    [
        'students:view',
        {
            title: 'Kursanci są poza Twoim zakresem',
            reason: 'Ta lista obejmuje dane osobowe wszystkich osób szkolonych w szkole.',
            ask: ['canViewStudents'],
        },
    ],
    [
        'students:manage',
        {
            title: 'Edycja kursantów jest poza Twoim zakresem',
            reason: 'Zmiany w danych osób szkolonych trafiają do dokumentacji szkoły.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'documents:view',
        {
            title: 'Dokumenty kursantów są poza Twoim zakresem',
            reason: 'Teczki zawierają dane osobowe, więc otwiera je tylko osoba, która je prowadzi.',
            ask: ['canViewDocuments'],
        },
    ],
    [
        'exams:view',
        {
            title: 'Egzaminy są poza Twoim zakresem',
            reason: 'Wyniki egzaminów są częścią dokumentacji kursanta.',
            ask: ['canViewExams'],
        },
    ],
    [
        'lessons:view',
        {
            title: 'Zajęcia całej szkoły są poza Twoim zakresem',
            reason: 'Plan zajęć obejmuje jazdy wszystkich instruktorów szkoły.',
            ask: ['canViewLessons'],
        },
    ],
    [
        'staff:view',
        {
            title: 'Kadra jest poza Twoim zakresem',
            reason: 'Dane pracowników i ich terminy badań prowadzi właściciel.',
            ask: ['canViewStaff'],
        },
    ],
    [
        'staff:manage',
        {
            title: 'Edycja kadry jest poza Twoim zakresem',
            reason: 'Zmiany w zespole i w dostępach zapisuje właściciel.',
            ask: ['canManageStaff'],
        },
    ],
    [
        'vehicles:view',
        {
            title: 'Pojazdy są poza Twoim zakresem',
            reason: 'Ta część panelu obejmuje flotę szkoły, jej dostępność i terminy techniczne.',
            ask: ['canViewVehicles'],
        },
    ],
    [
        'pricing:view',
        {
            title: 'Cennik i kursy są poza Twoim zakresem',
            reason: 'Ceny i skład oferty ustala właściciel szkoły.',
            ask: ['canViewPricing'],
        },
    ],
    [
        'reviews:view',
        {
            title: 'Opinie i zdawalność są poza Twoim zakresem',
            reason: 'Ta część panelu zbiera opinie kursantów i wyniki egzaminów państwowych.',
            ask: ['canViewReviews'],
        },
    ],
    [
        'finances:view',
        {
            title: 'Finanse są poza Twoim zakresem',
            reason: 'Wpłaty, rozliczenia i wypłaty widzi osoba prowadząca pieniądze szkoły.',
            ask: ['canViewFinances'],
        },
    ],
    [
        'settings:view',
        {
            title: 'Ustawienia szkoły są poza Twoim zakresem',
            reason: 'Dane szkoły, oddziały i godziny pracy prowadzi właściciel.',
            ask: ['canViewSchoolSettings'],
        },
    ],
    [
        'chat:view',
        {
            title: 'Wiadomości z kursantami są poza Twoim zakresem',
            reason: 'Rozmowy prowadzi ten, kto uczy albo obsługuje kursanta.',
            // Derived on the backend from either of these (CHAT_PERMISSION_KEYS).
            ask: ['canManageStudents', 'canTeachLessons'],
        },
    ],
    [
        'action:view_lesson_documentation',
        {
            title: 'Dokumentacja lekcji jest poza Twoim zakresem',
            reason: 'Karty przeprowadzonych zajęć to dokument szkoły z danymi kursanta.',
            ask: ['canViewLessonDocumentation'],
        },
    ],
    [
        'action:manage_school_availability',
        {
            title: 'Dostępność szkoły jest poza Twoim zakresem',
            reason: 'Godziny pracy i dodatkowe terminy całej szkoły ustawia właściciel.',
            ask: ['canManageAvailability'],
        },
    ],
    [
        'action:manage_own_availability',
        {
            title: 'Grafik jest poza Twoim zakresem',
            reason: 'Swoją dostępność ustawia osoba prowadząca zajęcia.',
            ask: ['canManageAvailability'],
        },
    ],
    [
        'section:school-calendar',
        {
            title: 'Kalendarz szkoły jest poza Twoim zakresem',
            reason: 'Kalendarz pokazuje grafiki, nieobecności i jazdy całej kadry.',
            ask: ['canManageAvailability'],
        },
    ],
    [
        'section:lesson-calendar',
        {
            title: 'Kalendarz jazd jest poza Twoim zakresem',
            reason: 'Kalendarz pokazuje grafik jednego instruktora, a Twój dostęp nie sięga żadnego. Jazdy swojego zakresu masz na liście w zakładce Przegląd.',
            ask: ['canManageLessons'],
        },
    ],
    [
        'section:lesson-documentation-history',
        {
            title: 'Historia zmian jest poza Twoim zakresem',
            reason: 'Historia zmian wpisu to część dokumentacji lekcji.',
            ask: ['canViewLessonDocumentation'],
        },
    ],
    [
        'section:lesson-documentation-amendments',
        {
            title: 'Korekty wpisu są poza Twoim zakresem',
            reason: 'Korekty wpisu oficjalnego to część dokumentacji lekcji.',
            ask: ['canViewLessonDocumentation'],
        },
    ],
    [
        'section:document-export',
        {
            title: 'Eksport dokumentów jest poza Twoim zakresem',
            reason: 'Eksport obejmuje dane i dokumenty kursantów.',
            ask: ['canViewStudents'],
        },
    ],
    [
        'section:analytics',
        {
            title: 'Analityka jest poza Twoim zakresem',
            reason: 'Raporty łączą dane o kursantach, pieniądzach i opiniach całej szkoły.',
            ask: ['canViewFinances', 'canViewReviews'],
        },
    ],
    [
        'section:receivables',
        {
            title: 'Należności są poza Twoim zakresem',
            reason: 'Zestawienie zaległości to dane finansowe szkoły.',
            ask: ['canViewFinances'],
        },
    ],
    [
        'section:finances',
        {
            title: 'Finanse i cennik są poza Twoim zakresem',
            reason: 'Ta część panelu zbiera pieniądze szkoły i jej ofertę.',
            ask: ['canViewFinances', 'canViewPricing'],
        },
    ],
    [
        'tab:finances:payments',
        {
            title: 'Płatności są poza Twoim zakresem',
            reason: 'Lista wpłat pokazuje kwoty i osoby, które je wniosły.',
            ask: ['canViewFinances'],
        },
    ],
    [
        'tab:finances:settlements',
        {
            title: `Wypłaty z ${BRAND_NAME} są poza Twoim zakresem`,
            reason: 'To pieniądze, które operator płatności przekazuje na konto szkoły.',
            ask: ['canViewFinances'],
        },
    ],
    [
        'tab:finances:instructors',
        {
            title: 'Wypłaty instruktorów są poza Twoim zakresem',
            reason: 'Stawki i wypłaty instruktorów to dane finansowe szkoły.',
            ask: ['canViewFinances'],
        },
    ],
    [
        'tab:finances:orders',
        {
            title: 'Zamówienia usług są poza Twoim zakresem',
            reason: 'Zamówienia to płatne usługi kupione przez kursantów.',
            ask: ['canViewFinances'],
        },
    ],
    [
        // Payouts are computed from the lessons taught, so the list asks for
        // lessons on top of the finances that opened the tab.
        'section:instructor-payouts',
        {
            title: 'Wypłaty instruktorów wymagają wglądu w zajęcia',
            reason: 'Wypłata liczy się z przeprowadzonych jazd, więc oprócz finansów potrzebny jest dostęp do planu zajęć.',
            ask: ['canViewLessons'],
        },
    ],
    [
        'scope:finances:payouts',
        {
            title: 'Wypłaty są poza Twoim zakresem danych',
            reason: `${PAYOUTS_NEED_SCHOOL_SCOPE} ${SCOPE_OWNER}`,
            ask: [],
        },
    ],
    [
        'scope:finances:payouts-summary',
        {
            title: 'Wypłaty są poza Twoim zakresem danych',
            reason: `${PAYOUTS_NEED_SCHOOL_SCOPE} ${SCOPE_OWNER} Płatności swojego zakresu masz na liście poniżej.`,
            ask: [],
        },
    ],
    [
        'scope:finances:managerial-report',
        {
            title: 'Raport zarządczy wymaga zakresu całej szkoły',
            reason: `Raport obejmuje finanse całej szkoły, w tym wypłaty i reklamacje, których nie da się przypisać do oddziału. ${SCOPE_OWNER} Lista płatności powyżej pokazuje Twój zakres.`,
            ask: [],
        },
    ],
    [
        'section:operations',
        {
            title: 'Operacje są poza Twoim zakresem',
            reason: 'Ten moduł zbiera sprawy wymagające reakcji z całej szkoły i Twoja rola go nie obejmuje. Jeśli go potrzebujesz, zwróć się do właściciela szkoły, który ustala zakres Twojej roli.',
            // Module presence, not a permission switch: the backend registry
            // decides it, so there is nothing here for the owner to tick.
            ask: [],
        },
    ],
    [
        // The inbox reads the whole team's cases (get_staff_list_membership).
        'section:operations-inbox',
        {
            title: 'Skrzynka spraw jest poza Twoim zakresem',
            reason: 'Skrzynka zbiera sprawy całego zespołu, więc otwiera się razem z wglądem w kadrę.',
            ask: ['canViewStaff'],
        },
    ],
    [
        'tab:operations:queue',
        {
            title: 'Kolejka oczekujących jest poza Twoim zakresem',
            reason: 'Kolejka służy do przydzielania kursantów instruktorom.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:proposals',
        {
            title: 'Propozycje terminów są poza Twoim zakresem',
            reason: 'To propozycje terminów jazd wysyłane kursantom w imieniu szkoły.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:first-lesson',
        {
            title: 'Planowanie pierwszej jazdy jest poza Twoim zakresem',
            reason: 'Pierwszą jazdę ustala osoba prowadząca kursantów albo plan zajęć.',
            ask: ['canManageStudents', 'canManageLessons'],
        },
    ],
    [
        'tab:operations:lesson-settlements',
        {
            title: 'Rozliczenia jazd są poza Twoim zakresem',
            reason: 'Rozliczenia zajęć widzi ten, kto je prowadzi albo nimi zarządza.',
            ask: ['canTeachLessons', 'canManageLessons'],
        },
    ],
    // All three asked for a switch the owner does not have; the label is read
    // from the catalogue instead of retyped.
    [
        'tab:operations:tasks',
        {
            title: 'Zadania biura są poza Twoim zakresem',
            reason: 'To wspólna lista spraw do załatwienia w szkole.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:inquiries',
        {
            title: 'Zapytania kursantów są poza Twoim zakresem',
            reason: 'To kolejka pytań kierowanych do szkoły.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:authority-reports',
        {
            title: 'Zgłoszenia do nadzoru są poza Twoim zakresem',
            reason: 'Zestawienia z art. 27 obejmują wszystkie osoby szkolone, więc składa je kierownik szkoły.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:register',
        {
            title: 'Książka ewidencji jest poza Twoim zakresem',
            reason: 'Rejestr obejmuje wszystkie osoby szkolone w szkole.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:school-wide',
        {
            title: 'Książka ewidencji i zgłoszenia wymagają zasięgu całej szkoły',
            reason: `Książka ewidencji osób szkolonych jest z mocy ustawy jedna na ośrodek, a zgłoszenia idą do starosty za cały ośrodek, więc widzi je pracownik z zakresem danych całej szkoły. Twój zakres obejmuje tylko oddziały albo własnych kursantów. ${SCOPE_OWNER}`,
            ask: [],
        },
    ],
    [
        'school:no-membership',
        {
            title: 'Nie masz dostępu do tej szkoły',
            reason: 'Twoje konto nie jest przypisane do zespołu tej szkoły. Jeśli powinno tu być, poproś właściciela szkoły o dodanie.',
            ask: [],
        },
    ],
]);

const FALLBACK: AreaDenial = {
    title: 'Ta sekcja jest poza Twoim zakresem',
    reason: 'Twoja rola nie obejmuje tego obszaru panelu.',
    ask: [],
};

// Three reasons a place needs its own name instead of a capability: its door is
// wider than any single one, it is one tab of an area whose capability would
// name the whole area, or the rule is a local predicate over the policy or the
// data scope rather than a capability at all. Spelled out so a typo is a type
// error.
type SectionName =
    | 'section:analytics'
    | 'section:document-export'
    | 'section:finances'
    | 'section:instructor-payouts'
    | 'section:lesson-calendar'
    | 'section:lesson-documentation-amendments'
    | 'section:lesson-documentation-history'
    | 'section:operations'
    | 'section:operations-inbox'
    | 'section:receivables'
    | 'section:school-calendar'
    | 'tab:finances:instructors'
    | 'tab:finances:orders'
    | 'tab:finances:payments'
    | 'tab:finances:settlements'
    | 'tab:operations:queue'
    | 'tab:operations:proposals'
    | 'tab:operations:first-lesson'
    | 'tab:operations:lesson-settlements'
    | 'tab:operations:tasks'
    | 'tab:operations:inquiries'
    | 'tab:operations:authority-reports'
    | 'tab:operations:register'
    | 'tab:operations:school-wide'
    | 'scope:finances:managerial-report'
    | 'scope:finances:payouts'
    | 'scope:finances:payouts-summary'
    | 'school:no-membership';

export type DeniedRequirement = CapabilityName | PermissionKey | SectionName;

export const describeAreaDenial = (
    requirement: DeniedRequirement,
): { title: string; description: string } => {
    const denial = DENIALS.get(requirement) ?? FALLBACK;
    const sentence = denial.ask.length
        ? ` ${formatAskSentence(denial.ask)}`
        : '';
    return { title: denial.title, description: `${denial.reason}${sentence}` };
};

/** Exported for the test that keeps this map covering every gate in the panel. */
export const describedRequirements = (): string[] => [...DENIALS.keys()];
