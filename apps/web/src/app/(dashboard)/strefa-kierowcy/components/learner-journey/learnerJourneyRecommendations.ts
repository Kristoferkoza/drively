import { driverZoneRoutes, myCourseRoutes, searchRoutes } from '@/lib/routes';

import type { LearnerJourneyRecommendedActions } from './learnerJourneyTypes';

const getGoalRecommendedActions = (): LearnerJourneyRecommendedActions => [
    {
        label: 'Przejdź plan krok po kroku',
        description:
            'Zobacz całą drogę do prawa jazdy: co jest do zrobienia, w jakiej kolejności i czego wymaga każdy etap.',
        tag: 'Start',
        href: driverZoneRoutes.learnerJourney.format(),
    },
    {
        label: 'Sprawdź formalności PKK',
        description:
            'Zobacz dokumenty, badanie lekarskie i rzeczy wymagane przed zapisem do szkoły.',
        tag: 'Formalności',
        href: driverZoneRoutes.formalities.format(),
    },
    {
        label: 'Przejrzyj materiały do nauki',
        description:
            'Filmy, poradniki i checklisty od instruktorów, filtrowane po kategorii i temacie nauki.',
        tag: 'Materiały',
        href: driverZoneRoutes.educationalMaterials.format(),
    },
];

const getFormalitiesRecommendedActions =
    (): LearnerJourneyRecommendedActions => [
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
            href: driverZoneRoutes.educationalMaterials.format(),
        },
    ];

const getSchoolRecommendedActions = (): LearnerJourneyRecommendedActions => [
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
        href: driverZoneRoutes.educationalMaterials.format(),
    },
];

const getTheoryRecommendedActions = (): LearnerJourneyRecommendedActions => [
    {
        label: 'Ułóż plan nauki teorii',
        description:
            'Skorzystaj z narzędzi kursanta, żeby rozłożyć naukę i powtórki przed egzaminem.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.educationalMaterials.format(),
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
        href: driverZoneRoutes.educationalMaterials.format(),
    },
];

const getPracticeRecommendedActions = (): LearnerJourneyRecommendedActions => [
    {
        label: 'Kontroluj postęp jazd',
        description:
            'Zapisuj tematy do przećwiczenia i pytania do instruktora przed kolejnymi lekcjami.',
        tag: 'Najważniejsze teraz',
        href: driverZoneRoutes.educationalMaterials.format(),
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

const getExamRecommendedActions = (): LearnerJourneyRecommendedActions => [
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
        href: driverZoneRoutes.educationalMaterials.format(),
    },
    {
        label: 'Wróć do materiałów',
        description:
            'Powtórz tematy, które najczęściej powodują błędy na egzaminie.',
        tag: 'Powtórka',
        href: driverZoneRoutes.educationalMaterials.format(),
    },
];

const getAfterPassingRecommendedActions =
    (): LearnerJourneyRecommendedActions => [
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
            href: driverZoneRoutes.educationalMaterials.format(),
        },
    ];

export const getRecommendedActions = (
    activeStepId: string,
): LearnerJourneyRecommendedActions => {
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
