import { driverZoneRoutes, myCourseRoutes, searchRoutes } from '@/lib/routes';

import type { DriverZoneUserPreferences } from '../../lib/schemas';
import { getRecommendedActions } from './learnerJourneyRecommendations';
import { learnerJourneySteps } from './learnerJourneyStaticData';
import type {
    LearnerJourneyChecklistItem,
    LearnerJourneyChecklistItemStatus,
    LearnerJourneyChecklistSummary,
    LearnerJourneyProfile,
    LearnerJourneyStepStatus,
} from './learnerJourneyTypes';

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
        preferences.learningCategories.length > 0,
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

export const getLearnerJourneyProfile = (
    preferences: DriverZoneUserPreferences,
): LearnerJourneyProfile => {
    const hasPreferences = hasLearnerJourneyPreferences(preferences);
    const activeStepId = getLearnerJourneyActiveStepId(preferences);
    const preferredCategory = getPreferredLicenseCategory(preferences);
    const city = preferences.city || 'Nie ustawiono';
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
                description:
                    preferences.licenseCategories.length > 0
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
                    : 'uzupełnij miasto w preferencjach',
            },
        ],
        recommendedActions: getRecommendedActions(activeStepId),
    };
};

export const getLearnerJourneyStepStatus = (
    stepId: string,
    /**
     * Null when nobody is signed in (L26-DZ-04): the plan is the same for
     * everyone, the position in it is not. A guest sees every step as upcoming,
     * which is what an unwalked route looks like.
     */
    activeStepId: string | null,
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
                'Porównaj szkoły w Twojej okolicy pod kątem lokalizacji, opinii, oferty, cen oraz dostępności.',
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
