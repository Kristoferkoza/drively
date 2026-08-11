import { driverZoneRoutes, myCourseRoutes, searchRoutes } from '@/lib/routes';

import { getRecommendedActions } from './learnerJourneyRecommendations';
import { learnerJourneySteps } from './learnerJourneyStaticData';
import type {
    LearnerJourneyChecklistItem,
    LearnerJourneyChecklistItemStatus,
    LearnerJourneyChecklistSummary,
    LearnerJourneyProfile,
    LearnerJourneyStepStatus,
} from './learnerJourneyTypes';

/**
 * Where the learner actually is, read from their course rather than a form.
 *
 * This used to run on Driver Zone preferences: the learner declared a stage and
 * the plan believed them. Two things were wrong with that. A declaration goes
 * stale the moment somebody passes an exam and does not go back to edit a
 * settings page, and it made the plan claim knowledge it did not have, since an
 * empty form and a learner between two lessons produced the same answer.
 *
 * The facts are already here: an enrolment exists or it does not, theory has a
 * done and a required count, practice has hours, and an exam has a status. So
 * the step is derived, and the page says which fact put the learner there.
 */
export interface LearnerJourneyCourseFacts {
    /** The license category the learner is enrolled for, empty without a course. */
    category: string;
    /** The city of the school running the course, empty without a course. */
    city: string;
    theory: { done: number; required: number };
    practice: { done: number; required: number };
    exams: {
        examKind: 'INTERNAL' | 'STATE';
        examType: 'THEORY' | 'PRACTICAL';
        status: 'SCHEDULED' | 'PASSED' | 'FAILED' | 'CANCELLED';
    }[];
}

const isComplete = (part: { done: number; required: number }): boolean =>
    part.required > 0 && part.done >= part.required;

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

/**
 * Read from the end of the plan backwards: the furthest fact wins.
 *
 * A passed state practical exam is the end of this road, so it outranks a
 * practice counter that nobody closed. A scheduled or failed state exam means
 * the learner is at the exam whatever the hours say, because that is the thing
 * standing in front of them.
 */
const getLearnerJourneyActiveStepId = (
    facts: LearnerJourneyCourseFacts | null,
): string => {
    if (!facts) return 'goal';

    const stateExams = facts.exams.filter((exam) => exam.examKind === 'STATE');

    if (
        stateExams.some(
            (exam) => exam.examType === 'PRACTICAL' && exam.status === 'PASSED',
        )
    ) {
        return 'after-passing';
    }

    if (
        stateExams.some(
            (exam) => exam.status === 'SCHEDULED' || exam.status === 'FAILED',
        )
    ) {
        return 'exam';
    }

    if (isComplete(facts.theory) && isComplete(facts.practice)) {
        return 'exam';
    }

    if (facts.practice.done > 0 || isComplete(facts.theory)) {
        return 'practice';
    }

    return 'theory';
};

const getStageDescription = (
    activeStepId: string,
    facts: LearnerJourneyCourseFacts | null,
): string => {
    if (!facts) return 'zapisz się na kurs, żeby ścieżka ruszyła';

    switch (activeStepId) {
        case 'theory':
            return `teoria: ${facts.theory.done} z ${facts.theory.required} godzin`;
        case 'practice':
            return `jazdy: ${facts.practice.done} z ${facts.practice.required} godzin`;
        case 'exam':
            return 'egzamin państwowy przed Tobą';
        case 'after-passing':
            return 'egzamin praktyczny zdany';
        default:
            return 'na podstawie Twojego kursu';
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
    facts: LearnerJourneyCourseFacts | null,
): LearnerJourneyProfile => {
    const activeStepId = getLearnerJourneyActiveStepId(facts);
    const activeStepTitle = getStepTitle(activeStepId);
    const hasCourse = facts !== null;

    return {
        title: hasCourse
            ? `Twoja ścieżka: ${activeStepTitle}`
            : 'Start ścieżki kursanta',
        description: hasCourse
            ? 'Ten status wynika z Twojego kursu: postępu teorii, godzin jazd i statusu egzaminów. Zmienia się sam, kiedy zmienia się kurs.'
            : 'Plan jest ten sam dla każdego. Po zapisie na kurs Drively pokaże także, na którym kroku jesteś.',
        sourceBadge: hasCourse ? 'Na podstawie kursu' : 'Plan bez konta',
        activeStepId,
        progressPercent: getLearnerJourneyProgressPercent(activeStepId),
        statusItems: [
            {
                label: 'Cel',
                value: `Prawo jazdy kat. ${facts?.category || 'B'}`,
                description: hasCourse
                    ? 'kategoria z Twojego kursu'
                    : 'domyślny scenariusz startowy Drively',
            },
            {
                label: 'Etap',
                value: activeStepTitle,
                description: getStageDescription(activeStepId, facts),
            },
            {
                label: 'PKK',
                value: getPkkStatusLabel(activeStepId),
                description: 'status wynikający z aktualnego kroku ścieżki',
            },
            {
                label: 'Region',
                value: facts?.city || 'Nie ustawiono',
                description: hasCourse
                    ? 'miasto szkoły prowadzącej kurs'
                    : 'pojawi się po zapisie na kurs',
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

const getStepChecklistStatus = (
    stepId: string,
    activeStepId: string,
): LearnerJourneyChecklistItemStatus =>
    getLearnerJourneyStepStatus(stepId, activeStepId);

const getFirstActiveChecklistItemTitle = (
    items: LearnerJourneyChecklistItem[],
): string => {
    const activeItem = items.find((item) => item.status === 'active');

    return activeItem?.title ?? 'Przejdź do kolejnego kroku ścieżki';
};

export const getLearnerJourneyChecklist = (
    activeStepId: string,
): LearnerJourneyChecklistItem[] => [
    {
        id: 'formalities',
        title: 'Przejdź przez formalności i PKK',
        description:
            'Sprawdź dokumenty, badanie lekarskie, zdjęcie oraz profil kandydata na kierowcę przed zapisem do szkoły.',
        status: getStepChecklistStatus('formalities', activeStepId),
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
        status: getStepChecklistStatus('school', activeStepId),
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
        status: getStepChecklistStatus('theory', activeStepId),
        action: {
            label: 'Otwórz materiały',
            href: driverZoneRoutes.educationalMaterials.format(),
        },
    },
    {
        id: 'practice',
        title: 'Kontroluj postęp jazd',
        description:
            'Zapisuj tematy do powtórki, pytania do instruktora i obszary, które trzeba przećwiczyć przed egzaminem.',
        status: getStepChecklistStatus('practice', activeStepId),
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
        status: getStepChecklistStatus('exam', activeStepId),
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
        status: getStepChecklistStatus('after-passing', activeStepId),
        action: {
            label: 'Zobacz etap po zdaniu',
            href: driverZoneRoutes.afterPassing.format(),
        },
    },
];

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
