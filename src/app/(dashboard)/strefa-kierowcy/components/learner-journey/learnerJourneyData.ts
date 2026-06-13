import {
    BadgeCheck,
    BookOpenCheck,
    CalendarCheck,
    CarFront,
    ClipboardCheck,
    FileText,
    GraduationCap,
    MapPinned,
    Search,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import { driverZoneRoutes, myCourseRoutes, searchRoutes } from '@/lib/routes';

import type { DriverZoneUserPreferences } from '../../lib/schemas';

export interface LearnerJourneyAction {
    label: string;
    href: string;
}

export interface LearnerJourneyStep {
    id: string;
    order: string;
    stage: string;
    title: string;
    description: string;
    checklist: string[];
    primaryAction: LearnerJourneyAction;
    secondaryAction?: LearnerJourneyAction;
    icon: LucideIcon;
    color: BgIconColor;
}

export type LearnerJourneyStepStatus = 'completed' | 'active' | 'upcoming';

export interface LearnerJourneyMetric {
    label: string;
    value: string;
    description: string;
}

export interface LearnerJourneyStatusItem {
    label: string;
    value: string;
    description: string;
}

export interface LearnerJourneyRecommendedAction extends LearnerJourneyAction {
    description: string;
    tag: string;
}

export type LearnerJourneyChecklistItemStatus =
    | 'completed'
    | 'active'
    | 'upcoming';

export interface LearnerJourneyChecklistItem {
    id: string;
    title: string;
    description: string;
    status: LearnerJourneyChecklistItemStatus;
    action: LearnerJourneyAction;
}

export interface LearnerJourneyChecklistSummary {
    completedCount: number;
    totalCount: number;
    activeItemTitle: string;
}

export interface LearnerJourneyProfile {
    title: string;
    description: string;
    sourceBadge: string;
    activeStepId: string;
    progressPercent: number;
    statusItems: LearnerJourneyStatusItem[];
    recommendedActions: [
        LearnerJourneyRecommendedAction,
        ...LearnerJourneyRecommendedAction[],
    ];
}

export const learnerJourneyMetrics: LearnerJourneyMetric[] = [
    {
        label: 'Etapy',
        value: '7',
        description: 'od decyzji o kursie do pierwszych samodzielnych jazd',
    },
    {
        label: 'Najbliższy cel',
        value: 'PKK',
        description: 'formalny start kursu i zapis do szkoły jazdy',
    },
    {
        label: 'Rynek startowy',
        value: 'Warszawa',
        description: 'ścieżka przygotowana pod pierwsze wdrożenie w regionie',
    },
];

export const learnerJourneySteps: LearnerJourneyStep[] = [
    {
        id: 'goal',
        order: '01',
        stage: 'Start',
        title: 'Wybierz kategorię i cel kursu',
        description:
            'Ustal, czy chcesz szybko zdobyć prawo jazdy, spokojnie przejść cały proces, czy przygotować się do konkretnego terminu egzaminu.',
        checklist: [
            'wybierz kategorię prawa jazdy',
            'określ miasto i preferowany tryb nauki',
            'zapisz preferencje, żeby rekomendacje były trafniejsze',
        ],
        primaryAction: {
            label: 'Ustaw preferencje',
            href: driverZoneRoutes.preferences.format(),
        },
        secondaryAction: {
            label: 'Zobacz rekomendacje',
            href: driverZoneRoutes.forMe.format(),
        },
        icon: MapPinned,
        color: 'green',
    },
    {
        id: 'formalities',
        order: '02',
        stage: 'Formalności',
        title: 'Przygotuj PKK i dokumenty',
        description:
            'Zbierz dokumenty potrzebne do rozpoczęcia kursu, uporządkuj badania i sprawdź, co trzeba załatwić przed zapisem do szkoły.',
        checklist: [
            'sprawdź wymagane dokumenty i zdjęcie',
            'zaplanuj badanie lekarskie',
            'przygotuj się do wygenerowania profilu PKK',
        ],
        primaryAction: {
            label: 'Przejdź do formalności',
            href: driverZoneRoutes.formalities.format(),
        },
        icon: FileText,
        color: 'blue',
    },
    {
        id: 'school',
        order: '03',
        stage: 'Wybór szkoły',
        title: 'Porównaj szkoły w Warszawie i okolicy',
        description:
            'Przejdź do wyszukiwarki, porównaj oferty, opinie i dostępność, a potem wybierz szkołę pasującą do Twojego celu.',
        checklist: [
            'porównaj ceny kursów i jazd dodatkowych',
            'sprawdź lokalizacje, opinie oraz dostępność instruktorów',
            'wybierz szkołę, która pasuje do Twojego planu tygodnia',
        ],
        primaryAction: {
            label: 'Szukaj szkół jazdy',
            href: searchRoutes.schools.format(),
        },
        secondaryAction: {
            label: 'Oblicz koszt kursu',
            href: driverZoneRoutes.tools.format(),
        },
        icon: Search,
        color: 'purple',
    },
    {
        id: 'theory',
        order: '04',
        stage: 'Teoria',
        title: 'Ułóż naukę teorii',
        description:
            'Połącz materiały ze Strefy Kierowcy z modułem teorii, żeby regularnie ćwiczyć testy i nie zostawiać nauki na ostatni tydzień.',
        checklist: [
            'ustal dzienny czas nauki',
            'przerabiaj tematy z największym ryzykiem błędów',
            'wracaj do materiałów po słabszych wynikach',
        ],
        primaryAction: {
            label: 'Otwórz plan teorii',
            href: driverZoneRoutes.tools.format(),
        },
        secondaryAction: {
            label: 'Materiały edukacyjne',
            href: driverZoneRoutes.educationalMaterials.format(),
        },
        icon: BookOpenCheck,
        color: 'green',
    },
    {
        id: 'practice',
        order: '05',
        stage: 'Praktyka',
        title: 'Kontroluj postęp jazd',
        description:
            'Używaj checklist i pytań do instruktora, żeby każda lekcja miała konkretny cel, a braki były widoczne przed egzaminem.',
        checklist: [
            'zapisuj tematy do przećwiczenia z instruktorem',
            'pilnuj manewrów, obserwacji i jazdy po trudniejszych trasach',
            'sprawdzaj gotowość przed rezerwacją egzaminu',
        ],
        primaryAction: {
            label: 'Otwórz narzędzia',
            href: driverZoneRoutes.tools.format(),
        },
        secondaryAction: {
            label: 'Moje kursy',
            href: myCourseRoutes.list.format(),
        },
        icon: CarFront,
        color: 'blue',
    },
    {
        id: 'exam',
        order: '06',
        stage: 'Egzamin',
        title: 'Przygotuj ostatni tydzień przed WORD',
        description:
            'Zbierz materiały egzaminacyjne, najczęstsze błędy i checklistę gotowości w jednym miejscu, zanim wybierzesz termin egzaminu.',
        checklist: [
            'powtórz najczęstsze błędy praktyczne',
            'sprawdź, co zabrać na egzamin',
            'zaplanuj ostatnią jazdę kontrolną',
        ],
        primaryAction: {
            label: 'Przejdź do egzaminu',
            href: driverZoneRoutes.exam.format(),
        },
        icon: ClipboardCheck,
        color: 'yellow',
    },
    {
        id: 'after-passing',
        order: '07',
        stage: 'Po zdaniu',
        title: 'Zadbaj o pierwsze samodzielne jazdy',
        description:
            'Po zdanym egzaminie przejdź przez odbiór dokumentu, pierwsze trasy, koszty samochodu i przypomnienia świeżego kierowcy.',
        checklist: [
            'sprawdź, co dzieje się po zdanym egzaminie',
            'ustaw przypomnienia o ważnych terminach',
            'wróć do materiałów o bezpiecznych nawykach',
        ],
        primaryAction: {
            label: 'Zobacz etap po zdaniu',
            href: driverZoneRoutes.afterPassing.format(),
        },
        secondaryAction: {
            label: 'Ustaw przypomnienia',
            href: driverZoneRoutes.driverReminders.format(),
        },
        icon: BadgeCheck,
        color: 'green',
    },
];

export const learnerJourneyPrimaryActions: LearnerJourneyAction[] = [
    {
        label: 'Ustaw preferencje',
        href: driverZoneRoutes.preferences.format(),
    },
    {
        label: 'Znajdź szkołę jazdy',
        href: searchRoutes.schools.format(),
    },
    {
        label: 'Sprawdź gotowość',
        href: driverZoneRoutes.tools.format(),
    },
    {
        label: 'Przygotuj egzamin',
        href: driverZoneRoutes.exam.format(),
    },
];

const getPreferredLicenseCategory = (
    preferences: DriverZoneUserPreferences,
): string => {
    const [firstCategory] = preferences.licenseCategories;
    return firstCategory ?? 'B';
};

const hasLearnerJourneyPreferences = (
    preferences: DriverZoneUserPreferences,
): boolean => {
    return Boolean(
        preferences.city ||
            preferences.courseStage ||
            preferences.licenseCategories.length > 0 ||
            preferences.topics.length > 0 ||
            preferences.learningCategories.length > 0 ||
            preferences.jobOfferTypes.length > 0,
    );
};

const getCourseStageLabel = (
    courseStage: DriverZoneUserPreferences['courseStage'],
): string => {
    switch (courseStage) {
        case 'BEFORE_COURSE':
            return 'Przed kursem';
        case 'THEORY_IN_PROGRESS':
            return 'W trakcie teorii';
        case 'FIRST_DRIVES':
            return 'Pierwsze jazdy';
        case 'BEFORE_INTERNAL_EXAM':
            return 'Przed egzaminem wewnętrznym';
        case 'BEFORE_STATE_EXAM':
            return 'Przed egzaminem państwowym';
        case 'AFTER_FAILED_EXAM':
            return 'Po niezdanym egzaminie';
        case 'AFTER_PASSED_EXAM':
            return 'Po zdanym egzaminie';
        case '':
            return 'Nie ustawiono';
        default:
            return 'Nie ustawiono';
    }
};

const getStepTitle = (stepId: string): string => {
    const step = learnerJourneySteps.find((item) => item.id === stepId);
    return step?.stage ?? 'Start';
};

const getPkkStatusLabel = (activeStepId: string): string => {
    switch (activeStepId) {
        case 'goal':
        case 'formalities':
            return 'Do przygotowania';
        case 'school':
            return 'Potrzebny przy zapisie';
        case 'theory':
        case 'practice':
        case 'exam':
        case 'after-passing':
            return 'Powinien być już założony';
        default:
            return 'Do sprawdzenia';
    }
};

const getLearnerJourneyActiveStepId = (
    preferences: DriverZoneUserPreferences,
): string => {
    const hasCorePreferences = Boolean(
        preferences.city || preferences.licenseCategories.length > 0,
    );

    switch (preferences.courseStage) {
        case 'BEFORE_COURSE':
            return hasCorePreferences ? 'formalities' : 'goal';
        case 'THEORY_IN_PROGRESS':
            return 'theory';
        case 'FIRST_DRIVES':
        case 'BEFORE_INTERNAL_EXAM':
            return 'practice';
        case 'BEFORE_STATE_EXAM':
        case 'AFTER_FAILED_EXAM':
            return 'exam';
        case 'AFTER_PASSED_EXAM':
            return 'after-passing';
        case '':
            return hasCorePreferences ? 'school' : 'goal';
        default:
            return hasCorePreferences ? 'school' : 'goal';
    }
};

const getLearnerJourneyProgressPercent = (activeStepId: string): number => {
    const activeStepIndex = learnerJourneySteps.findIndex(
        (step) => step.id === activeStepId,
    );

    if (activeStepIndex === -1) return 0;

    return Math.round(
        ((activeStepIndex + 1) / learnerJourneySteps.length) * 100,
    );
};

const getGoalRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Ustaw preferencje',
        description:
            'Wybierz kategorię, miasto i etap kursu, żeby Drively mogło dopasować kolejne kroki.',
        tag: 'Start',
        href: driverZoneRoutes.preferences.format(),
    },
    {
        label: 'Sprawdź formalności PKK',
        description:
            'Zobacz dokumenty, badanie lekarskie i rzeczy wymagane przed zapisem do szkoły.',
        tag: 'Formalności',
        href: driverZoneRoutes.formalities.format(),
    },
    {
        label: 'Poznaj rekomendacje',
        description:
            'Przejdź do materiałów i aktualności dopasowanych do pierwszych preferencji.',
        tag: 'Dla mnie',
        href: driverZoneRoutes.forMe.format(),
    },
];

const getFormalitiesRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Dokończ formalności PKK',
        description:
            'Przejdź przez dokumenty, badanie lekarskie i przygotowanie do profilu kandydata na kierowcę.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.formalities.format(),
    },
    {
        label: 'Porównaj szkoły jazdy',
        description:
            'Sprawdź lokalizacje, opinie, ceny i dostępność szkół pasujących do Twojego tygodnia.',
        tag: 'Wybór szkoły',
        href: searchRoutes.schools.format(),
    },
    {
        label: 'Policz realny koszt kursu',
        description:
            'Uwzględnij kurs, badanie, zdjęcie, egzaminy, dokument i ewentualne jazdy dodatkowe.',
        tag: 'Budżet',
        href: driverZoneRoutes.tools.format(),
    },
];

const getSchoolRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Porównaj szkoły jazdy',
        description:
            'Sprawdź lokalizacje, opinie, ceny i dostępność szkół pasujących do Twojego tygodnia.',
        tag: 'Najważniejsze teraz',
        href: searchRoutes.schools.format(),
    },
    {
        label: 'Dokończ formalności PKK',
        description:
            'Upewnij się, że masz komplet dokumentów potrzebnych do zapisu na kurs.',
        tag: 'Formalności',
        href: driverZoneRoutes.formalities.format(),
    },
    {
        label: 'Zobacz rekomendacje',
        description:
            'Sprawdź materiały i lokalne aktualności dopasowane do zapisanych preferencji.',
        tag: 'Dla mnie',
        href: driverZoneRoutes.forMe.format(),
    },
];

const getTheoryRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Ułóż plan nauki teorii',
        description:
            'Skorzystaj z narzędzi kursanta, żeby rozłożyć naukę i powtórki przed egzaminem.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.tools.format(),
    },
    {
        label: 'Materiały edukacyjne',
        description:
            'Wróć do materiałów, które pomagają przejść przez trudniejsze tematy teorii.',
        tag: 'Nauka',
        href: driverZoneRoutes.educationalMaterials.format(),
    },
    {
        label: 'Sprawdź rekomendacje',
        description:
            'Zobacz treści dopasowane do kategorii, miasta i etapu kursu.',
        tag: 'Dla mnie',
        href: driverZoneRoutes.forMe.format(),
    },
];

const getPracticeRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Kontroluj postęp jazd',
        description:
            'Zapisuj tematy do przećwiczenia i pytania do instruktora przed kolejnymi lekcjami.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.tools.format(),
    },
    {
        label: 'Przejdź do kursów',
        description:
            'Sprawdź kursy, lekcje i elementy organizacyjne powiązane z Twoją szkołą.',
        tag: 'Mój kurs',
        href: myCourseRoutes.list.format(),
    },
    {
        label: 'Przygotuj egzamin',
        description:
            'Zobacz typowe błędy, checklisty i materiały przed egzaminem praktycznym.',
        tag: 'Egzamin',
        href: driverZoneRoutes.exam.format(),
    },
];

const getExamRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Przygotuj egzamin',
        description:
            'Przejdź przez najczęstsze błędy, rzeczy do zabrania i ostatnią jazdę kontrolną.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.exam.format(),
    },
    {
        label: 'Sprawdź gotowość',
        description:
            'Oceń manewry, jazdę miejską, teorię i stres przed rezerwacją terminu.',
        tag: 'Gotowość',
        href: driverZoneRoutes.tools.format(),
    },
    {
        label: 'Wróć do materiałów',
        description:
            'Powtórz tematy, które najczęściej powodują błędy na egzaminie.',
        tag: 'Powtórka',
        href: driverZoneRoutes.educationalMaterials.format(),
    },
];

const getAfterPassingRecommendedActions = (): [
    LearnerJourneyRecommendedAction,
    ...LearnerJourneyRecommendedAction[],
] => [
    {
        label: 'Zadbaj o etap po zdaniu',
        description:
            'Sprawdź odbiór dokumentu, pierwsze samodzielne jazdy, koszty auta i bezpieczne nawyki.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.afterPassing.format(),
    },
    {
        label: 'Ustaw przypomnienia',
        description:
            'Dodaj terminy OC, przeglądu, opon albo ważności dokumentów świeżego kierowcy.',
        tag: 'Terminy',
        href: driverZoneRoutes.driverReminders.format(),
    },
    {
        label: 'Poznaj ścieżki kariery',
        description:
            'Sprawdź, czy prawo jazdy może być początkiem pracy lub kolejnych kategorii.',
        tag: 'Kariera',
        href: driverZoneRoutes.careerGuide.format(),
    },
];

const getRecommendedActions = (
    activeStepId: string,
): [LearnerJourneyRecommendedAction, ...LearnerJourneyRecommendedAction[]] => {
    switch (activeStepId) {
        case 'goal':
            return getGoalRecommendedActions();
        case 'formalities':
            return getFormalitiesRecommendedActions();
        case 'school':
            return getSchoolRecommendedActions();
        case 'theory':
            return getTheoryRecommendedActions();
        case 'practice':
            return getPracticeRecommendedActions();
        case 'exam':
            return getExamRecommendedActions();
        case 'after-passing':
            return getAfterPassingRecommendedActions();
        default:
            return getGoalRecommendedActions();
    }
};

export const getLearnerJourneyProfile = (
    preferences: DriverZoneUserPreferences,
): LearnerJourneyProfile => {
    const hasPreferences = hasLearnerJourneyPreferences(preferences);
    const activeStepId = getLearnerJourneyActiveStepId(preferences);
    const preferredCategory = getPreferredLicenseCategory(preferences);
    const city = preferences.city || 'Warszawa i okolice';
    const courseStageLabel = getCourseStageLabel(preferences.courseStage);
    const activeStepTitle = getStepTitle(activeStepId);

    return {
        title: hasPreferences
            ? `Twoja ścieżka: ${activeStepTitle}`
            : 'Start ścieżki kursanta',
        description: hasPreferences
            ? 'Ten status korzysta z zapisanych preferencji Strefy kierowcy. Zmienisz go przez aktualizację miasta, kategorii i etapu kursu.'
            : 'Uzupełnij preferencje, żeby Drively mogło dopasować aktywny krok, region, kategorię prawa jazdy i rekomendowane akcje.',
        sourceBadge: hasPreferences
            ? 'Na podstawie preferencji'
            : 'Uzupełnij preferencje',
        activeStepId,
        progressPercent: getLearnerJourneyProgressPercent(activeStepId),
        statusItems: [
            {
                label: 'Cel',
                value: `Prawo jazdy kat. ${preferredCategory}`,
                description: preferences.licenseCategories.length > 0
                    ? 'kategoria zapisana w preferencjach'
                    : 'domyślny scenariusz startowy Drively',
            },
            {
                label: 'Etap',
                value: courseStageLabel,
                description: preferences.courseStage
                    ? 'etap zapisany w preferencjach'
                    : 'uzupełnij go, żeby lepiej dopasować ścieżkę',
            },
            {
                label: 'PKK',
                value: getPkkStatusLabel(activeStepId),
                description: 'status wynikający z aktualnego kroku ścieżki',
            },
            {
                label: 'Region',
                value: city,
                description: preferences.city
                    ? 'miasto zapisane w preferencjach'
                    : 'pierwszy rynek wdrożenia aplikacji',
            },
        ],
        recommendedActions: getRecommendedActions(activeStepId),
    };
};

export const getLearnerJourneyStepStatus = (
    stepId: string,
    activeStepId: string,
): LearnerJourneyStepStatus => {
    const activeStepIndex = learnerJourneySteps.findIndex(
        (step) => step.id === activeStepId,
    );
    const stepIndex = learnerJourneySteps.findIndex(
        (step) => step.id === stepId,
    );

    if (activeStepIndex === -1 || stepIndex === -1) {
        return 'upcoming';
    }

    if (stepIndex < activeStepIndex) {
        return 'completed';
    }

    if (stepIndex === activeStepIndex) {
        return 'active';
    }

    return 'upcoming';
};

const hasBasicLearnerPreferences = (
    preferences: DriverZoneUserPreferences,
): boolean => {
    return Boolean(
        preferences.city &&
            preferences.courseStage &&
            preferences.licenseCategories.length > 0,
    );
};

const getPreferencesChecklistStatus = (
    preferences: DriverZoneUserPreferences,
): LearnerJourneyChecklistItemStatus => {
    return hasBasicLearnerPreferences(preferences) ? 'completed' : 'active';
};

const getStepChecklistStatus = (
    stepId: string,
    activeStepId: string,
    preferencesCompleted: boolean,
): LearnerJourneyChecklistItemStatus => {
    const stepStatus = getLearnerJourneyStepStatus(stepId, activeStepId);

    if (stepStatus === 'completed') {
        return 'completed';
    }

    if (stepStatus === 'active') {
        return preferencesCompleted ? 'active' : 'upcoming';
    }

    return 'upcoming';
};

const getFirstActiveChecklistItemTitle = (
    items: LearnerJourneyChecklistItem[],
): string => {
    const activeItem = items.find((item) => item.status === 'active');

    return activeItem?.title ?? 'Przejdź do kolejnego kroku ścieżki';
};

export const getLearnerJourneyChecklist = (
    preferences: DriverZoneUserPreferences,
    activeStepId: string,
): LearnerJourneyChecklistItem[] => {
    const preferencesCompleted = hasBasicLearnerPreferences(preferences);

    return [
        {
            id: 'preferences',
            title: 'Ustaw preferencje ścieżki',
            description:
                'Wybierz kategorię, miasto oraz etap kursu, żeby kolejne sekcje Strefy Kierowcy działały na wspólnym kontekście.',
            status: getPreferencesChecklistStatus(preferences),
            action: {
                label: 'Przejdź do preferencji',
                href: driverZoneRoutes.preferences.format(),
            },
        },
        {
            id: 'formalities',
            title: 'Przejdź przez formalności i PKK',
            description:
                'Sprawdź dokumenty, badanie lekarskie, zdjęcie oraz profil kandydata na kierowcę przed zapisem do szkoły.',
            status: getStepChecklistStatus(
                'formalities',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Otwórz formalności',
                href: driverZoneRoutes.formalities.format(),
            },
        },
        {
            id: 'school',
            title: 'Porównaj i wybierz szkołę jazdy',
            description:
                'Porównaj szkoły w Warszawie i okolicy pod kątem lokalizacji, opinii, oferty, cen oraz dostępności.',
            status: getStepChecklistStatus(
                'school',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Szukaj szkół',
                href: searchRoutes.schools.format(),
            },
        },
        {
            id: 'theory',
            title: 'Ułóż plan nauki teorii',
            description:
                'Połącz materiały edukacyjne, powtórki i codzienny czas nauki, żeby nie zostawiać testów na ostatni tydzień.',
            status: getStepChecklistStatus(
                'theory',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Otwórz narzędzia',
                href: driverZoneRoutes.tools.format(),
            },
        },
        {
            id: 'practice',
            title: 'Kontroluj postęp jazd',
            description:
                'Zapisuj tematy do powtórki, pytania do instruktora i obszary, które trzeba przećwiczyć przed egzaminem.',
            status: getStepChecklistStatus(
                'practice',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Przejdź do kursów',
                href: myCourseRoutes.list.format(),
            },
        },
        {
            id: 'exam',
            title: 'Sprawdź gotowość do WORD',
            description:
                'Przejdź przez najczęstsze błędy, rzeczy do zabrania, stres i ostatnią jazdę kontrolną.',
            status: getStepChecklistStatus(
                'exam',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Przygotuj egzamin',
                href: driverZoneRoutes.exam.format(),
            },
        },
        {
            id: 'after-passing',
            title: 'Zadbaj o etap po zdaniu',
            description:
                'Sprawdź odbiór dokumentu, pierwsze samodzielne jazdy, przypomnienia i podstawowe koszty świeżego kierowcy.',
            status: getStepChecklistStatus(
                'after-passing',
                activeStepId,
                preferencesCompleted,
            ),
            action: {
                label: 'Zobacz etap po zdaniu',
                href: driverZoneRoutes.afterPassing.format(),
            },
        },
    ];
};

export const getLearnerJourneyChecklistSummary = (
    items: LearnerJourneyChecklistItem[],
): LearnerJourneyChecklistSummary => {
    const completedCount = items.filter(
        (item) => item.status === 'completed',
    ).length;

    return {
        completedCount,
        totalCount: items.length,
        activeItemTitle: getFirstActiveChecklistItemTitle(items),
    };
};

export const learnerJourneyNextStepCards: LearnerJourneyStep[] =
    learnerJourneySteps.slice(0, 3);

export const learnerJourneySummaryIcon = GraduationCap;

export const learnerJourneyPlannerIcon = CalendarCheck;
