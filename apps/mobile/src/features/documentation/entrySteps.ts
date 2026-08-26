import { type LessonDocumentation, type LessonOfficialEntry } from './api';

export type DocumentationStep =
    | 'not-completed'
    | 'missing-data'
    | 'awaiting-instructor'
    | 'awaiting-student'
    | 'ready-to-lock'
    | 'locked';

/**
 * The fields the backend refuses to sign without.
 *
 * Mirrors `_build_signature_readiness_errors`. Checking them here does not
 * replace that check - it decides what the screen says before the instructor
 * hands the phone to the learner, instead of finding out at the signature.
 */
const REQUIRED_SNAPSHOTS: (keyof LessonOfficialEntry)[] = [
    'studentNameSnapshot',
    'categorySnapshot',
    'vehicleRegistrationSnapshot',
    'instructorNameSnapshot',
    'instructorRecordNumberSnapshot',
    'lessonDate',
    'startedAt',
    'endedAt',
    'durationMinutes',
    'practiceUnits',
];

export function getMissingFields(entry: LessonOfficialEntry): string[] {
    return REQUIRED_SNAPSHOTS.filter((field) => {
        const value = entry[field];
        return value === null || value === '' || value === undefined;
    });
}

/**
 * Where this entry stands, as one answer.
 *
 * The order is the regulation's: both parties sign after the lesson (§ 8 ust.
 * 1), the instructor first because it is their record, and only a fully signed
 * entry can be locked. Deriving it once keeps the screen from asking the same
 * question three times and answering it differently.
 */
export function getDocumentationStep(
    documentation: LessonDocumentation,
): DocumentationStep {
    const entry = documentation.officialEntry;

    // The backend creates the entry at completion, so no entry means the lesson
    // is not closed yet - and nothing here applies.
    if (!entry || documentation.lesson.status !== 'completed') {
        return 'not-completed';
    }
    if (entry.lockedAt) return 'locked';
    if (getMissingFields(entry).length > 0) return 'missing-data';
    if (!entry.instructorSignedAt) return 'awaiting-instructor';
    if (!entry.studentSignedAt) return 'awaiting-student';
    return 'ready-to-lock';
}

type StepCopy = { title: string; description: string };

const STEP_COPY: Record<DocumentationStep, StepCopy> = {
    'not-completed': {
        title: 'Jazda jeszcze trwa',
        description:
            'Kartę zajęć wypełnia się po zakończeniu jazdy. Najpierw zamknij jazdę, potem wróć tutaj.',
    },
    'missing-data': {
        title: 'Brakuje danych do podpisu',
        description:
            'Wpisu nie da się podpisać, dopóki szkoła nie uzupełni brakujących pól. Skontaktuj się z biurem.',
    },
    'awaiting-instructor': {
        title: 'Twój podpis',
        description:
            'Podpisujesz jako instruktor prowadzący. Potem oddaj telefon kursantowi.',
    },
    'awaiting-student': {
        title: 'Podpis kursanta',
        description:
            'Oddaj telefon kursantowi. Podpisuje tę samą kartę, którą właśnie podpisałeś.',
    },
    'ready-to-lock': {
        title: 'Karta gotowa do zamknięcia',
        description:
            'Obie strony podpisały. Zamknięcie blokuje wpis, od tego momentu zmiana wymaga korekty z uzasadnieniem.',
    },
    locked: {
        title: 'Karta zamknięta',
        description:
            'Wpis jest zablokowany. Poprawka jest możliwa tylko jako korekta, którą zatwierdza szkoła. Skontaktuj się z właścicielem szkoły lub biurem, żeby ją zgłosić.',
    },
};

export function getStepCopy(step: DocumentationStep): StepCopy {
    return STEP_COPY[step];
}
