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

export interface LearnerJourneyProfile {
    title: string;
    description: string;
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

export const learnerJourneyProfile: LearnerJourneyProfile = {
    title: 'Kandydat przed wyborem szkoły',
    description:
        'Domyślny scenariusz startowy dla osoby z Warszawy i okolic, która chce zdobyć prawo jazdy kat. B i jeszcze porównuje szkoły jazdy.',
    activeStepId: 'school',
    progressPercent: 38,
    statusItems: [
        {
            label: 'Cel',
            value: 'Prawo jazdy kat. B',
            description: 'najczęstszy scenariusz startowy Drively',
        },
        {
            label: 'Etap',
            value: 'Wybór szkoły',
            description: 'po decyzji i podstawowych formalnościach',
        },
        {
            label: 'PKK',
            value: 'Do przygotowania',
            description: 'krok formalny przed zapisem na kurs',
        },
        {
            label: 'Region',
            value: 'Warszawa i okolice',
            description: 'pierwszy rynek wdrożenia aplikacji',
        },
    ],
    recommendedActions: [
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
                'Przejdź przez dokumenty, badanie lekarskie i przygotowanie do profilu kandydata na kierowcę.',
            tag: 'Formalności',
            href: driverZoneRoutes.formalities.format(),
        },
        {
            label: 'Policz realny koszt kursu',
            description:
                'Uwzględnij kurs, badanie, zdjęcie, egzaminy, dokument i ewentualne jazdy dodatkowe.',
            tag: 'Budżet',
            href: driverZoneRoutes.tools.format(),
        },
    ],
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

export const learnerJourneyNextStepCards: LearnerJourneyStep[] =
    learnerJourneySteps.slice(0, 3);

export const learnerJourneySummaryIcon = GraduationCap;

export const learnerJourneyPlannerIcon = CalendarCheck;
