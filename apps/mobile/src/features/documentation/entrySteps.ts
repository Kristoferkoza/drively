import { type LessonDocumentation, type LessonOfficialEntry } from './api';

export type DocumentationStep =
    | 'not-completed'
    | 'missing-data'
    | 'awaiting-instructor'
    | 'awaiting-student'
    | 'ready-to-lock'
    | 'locked';

// Mirrors `_build_signature_readiness_errors`. Checking here does not replace
// that check: it decides what the screen says before the instructor hands the
// phone to the learner, rather than at the signature itself.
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

// The regulation's order: the instructor signs first, then the learner (the backend's
// flag, which web reads too), and only a fully signed entry can be locked. One
// derivation keeps the screen from answering the same question three ways.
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
    if (entry.canConfirmStudentSignature) return 'awaiting-student';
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
            'Podpisujesz jako instruktor prowadzący. Potem kursant podpisze tę kartę u siebie.',
    },
    'awaiting-student': {
        title: 'Podpis kursanta',
        description:
            'Kursant podpisuje tę kartę sam, zalogowany na swoje konto. Odnotuj podpis papierowy tylko wtedy, gdy podpisał na papierze.',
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

// The office sees the card too, but the instructor's signature is only the instructor's own.
const AWAITING_ANOTHER_INSTRUCTOR: StepCopy = {
    title: 'Czeka na podpis instruktora',
    description:
        'Kartę podpisuje instruktor prowadzący tę jazdę, na swoim koncie. Potem kursant podpisze ją u siebie.',
};

export function getStepCopy(
    step: DocumentationStep,
    canSign: boolean,
): StepCopy {
    return step === 'awaiting-instructor' && !canSign
        ? AWAITING_ANOTHER_INSTRUCTOR
        : STEP_COPY[step];
}
