import {
    getPermissionLabel,
    type CapabilityName,
    type PermissionKey,
} from '@/lib/work-permissions';

/**
 * What a person is told when a section of the panel is outside their role.
 *
 * The pattern itself was settled in L26-DS-04 and five pages already used it. The
 * review of 2026-08-07 measured how far it reached: across 53 restricted answers
 * an instructor or the office got the exemplary denial 6 times, "Nie znaleziono
 * strony" 42 times and a crash screen 5 times. The coarse gate
 * (`getSchoolAccessOrNotFound`) called `notFound()`, so a section that exists and
 * is visible to the owner told everybody else that the address is wrong.
 *
 * Copy lives here rather than in each page for the reason the five hand-written
 * ones show: the same missing permission was described three different ways.
 * The name of the permission is **read** from `PERMISSION_META` through
 * `getPermissionLabel`, never retyped, so the sentence always names the switch
 * the owner actually sees on the staff screen.
 *
 * Titles are written out instead of templated because Polish will not template:
 * "Finanse **są** poza Twoim zakresem" and "Kadra **jest** poza Twoim zakresem"
 * do not share a form.
 */

interface AreaDenial {
    title: string;
    /** Why the section is restricted; the permission sentence is appended. */
    reason: string;
    /** Whose label to name. Several keys mean any one of them opens the section. */
    ask: PermissionKey[];
}

/** Exported for the test that pins the "several keys" join grammar (QA-DESIGN-031: no live entry has 3+ keys any more). */
export const formatAskSentence = (keys: PermissionKey[]) => {
    const labels = keys.map((key) => `„${getPermissionLabel(key)}”`);
    if (labels.length === 1)
        return `Poproś właściciela o uprawnienie ${labels[0]}.`;
    const last = labels[labels.length - 1];
    const rest = labels.slice(0, -1).join(', ');
    return `Poproś właściciela o jedno z uprawnień: ${rest} lub ${last}.`;
};

const DENIALS = new Map<string, AreaDenial>([
    [
        'students:view',
        {
            title: 'Kursanci są poza Twoim zakresem',
            reason: 'Ta lista obejmuje osoby szkolone w całej szkole, więc prowadzi ją biuro.',
            ask: ['canViewStudents'],
        },
    ],
    [
        'students:manage',
        {
            title: 'Edycja kursantów jest poza Twoim zakresem',
            reason: 'Zmiany w danych osób szkolonych zapisuje sekretariat.',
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
            reason: 'Wyniki egzaminów prowadzi biuro razem z dokumentacją kursanta.',
            ask: ['canViewExams'],
        },
    ],
    [
        'lessons:view',
        {
            title: 'Zajęcia całej szkoły są poza Twoim zakresem',
            reason: 'Widzisz swoje jazdy; plan całego zespołu prowadzi biuro.',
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
            reason: 'Flotę, jej dostępność i terminy techniczne prowadzi biuro.',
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
            reason: 'Opinie kursantów i wyniki egzaminów państwowych obsługuje biuro.',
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
            reason: 'Karty przeprowadzonych zajęć to dokument szkoły, prowadzony przez biuro i instruktora.',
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
        'canManageAvailability',
        {
            title: 'Dostępność kadry jest poza Twoim zakresem',
            reason: 'Grafiki i nieobecności prowadzi biuro razem z właścicielem.',
            ask: ['canManageAvailability'],
        },
    ],
    [
        'section:analytics',
        {
            title: 'Analityka jest poza Twoim zakresem',
            reason: 'Raporty łączą dane o kursantach, pieniądzach i opiniach, więc otwiera je biuro.',
            ask: ['canViewFinances', 'canViewReviews'],
        },
    ],
    [
        'section:operations',
        {
            title: 'Operacje są poza Twoim zakresem',
            reason: 'Ten moduł zbiera sprawy wymagające reakcji z całej szkoły i Twoja rola go nie obejmuje.',
            // Module presence, not a permission switch: the backend registry
            // decides it, so there is nothing here for the owner to tick.
            ask: [],
        },
    ],
    [
        'tab:operations:queue',
        {
            title: 'Kolejka oczekujących jest poza Twoim zakresem',
            reason: 'Przydzielaniem kursantów do instruktorów zajmuje się sekretariat.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:proposals',
        {
            title: 'Propozycje terminów są poza Twoim zakresem',
            reason: 'Propozycje jazd wysyłane kursantom prowadzi sekretariat.',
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
    // The three below were written by hand on their pages and the audit called
    // the first one the pattern to follow. They are moved here unchanged in
    // substance and corrected in one detail: all three asked for „Kursanci:
    // zarządzanie", which is not a switch the owner has. The label is
    // „Edycja kursantów", and now it is read instead of retyped.
    [
        'tab:operations:tasks',
        {
            title: 'Zadania biura są poza Twoim zakresem',
            reason: 'To lista spraw prowadzona przez sekretariat.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:inquiries',
        {
            title: 'Zapytania kursantów są poza Twoim zakresem',
            reason: 'To kolejka prowadzona przez sekretariat.',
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
            reason: 'Rejestr obejmuje wszystkie osoby szkolone w szkole, więc prowadzi go biuro.',
            ask: ['canManageStudents'],
        },
    ],
    [
        'tab:operations:school-wide',
        {
            title: 'Książka ewidencji i zgłoszenia wymagają zasięgu całej szkoły',
            reason: 'Książka ewidencji osób szkolonych jest z mocy ustawy jedna na ośrodek, a zgłoszenia idą do starosty za cały ośrodek, więc widzi je pracownik z zakresem danych całej szkoły. Twój zakres obejmuje tylko oddziały albo własnych kursantów.',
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

/**
 * A section or tab named directly.
 *
 * Two reasons a place needs its own name instead of a capability: its door is
 * wider than any single one (analytics), or the rule is a local predicate over
 * the policy rather than a capability at all (the operations tabs). Spelled out
 * so a typo is a type error and not a screen reading "Ta sekcja".
 */
type SectionName =
    | 'section:analytics'
    | 'section:operations'
    | 'tab:operations:queue'
    | 'tab:operations:proposals'
    | 'tab:operations:first-lesson'
    | 'tab:operations:lesson-settlements'
    | 'tab:operations:tasks'
    | 'tab:operations:inquiries'
    | 'tab:operations:authority-reports'
    | 'tab:operations:register'
    | 'tab:operations:school-wide'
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
