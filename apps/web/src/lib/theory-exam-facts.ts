import { formatCountPl, type PluralForms } from '@/utils/pluralize-pl';

// Format of the Polish state theory exam, identical for every category: only the
// 12 specialist questions differ. Mirrors the backend blueprint. Stable legal
// constants, so nothing fetches them at runtime.
export const theoryExamFacts = {
    totalQuestions: 32,
    timeLimitMinutes: 25,
    passScore: 68,
    maxScore: 74,
} as const;

// Mirrors FREE_THEORY_EXAM_ATTEMPTS_PER_DAY in the backend's payments constants,
// pinned by a test; a signed-in page reads the live value from the access summary.
export const FREE_EXAM_ATTEMPTS_PER_DAY = 1;

export const MOCK_EXAM_FORMS: PluralForms = {
    one: 'egzamin próbny',
    few: 'egzaminy próbne',
    many: 'egzaminów próbnych',
};

export const FULL_MOCK_EXAM_FORMS: PluralForms = {
    one: 'pełny egzamin próbny',
    few: 'pełne egzaminy próbne',
    many: 'pełnych egzaminów próbnych',
};

/** Public copy spells the usual one out: "jeden pełny egzamin próbny". */
export const formatFreeExamAttempts = (forms: PluralForms): string =>
    FREE_EXAM_ATTEMPTS_PER_DAY === 1
        ? `jeden ${forms.one}`
        : formatCountPl(FREE_EXAM_ATTEMPTS_PER_DAY, forms);

// Stands above every button that starts the guest exam, because opening it already
// spends the day's attempt (docs/features/theory.md).
export const GUEST_EXAM_RULES = `Bez logowania masz ${formatFreeExamAttempts(FULL_MOCK_EXAM_FORMS)} dziennie: 32 pytania w 25 minut. Liczy się rozpoczęcie, więc przerwany egzamin też zużywa to podejście.`;

/** Prose that counts questions stays literal: Polish inflects nouns after a numeral. */
export const theoryExamPreviewFacts = [
    {
        label: 'Czas na egzamin',
        value: `${theoryExamFacts.timeLimitMinutes} min`,
    },
    { label: 'Liczba pytań', value: String(theoryExamFacts.totalQuestions) },
    {
        label: 'Próg zaliczenia',
        value: `${theoryExamFacts.passScore} / ${theoryExamFacts.maxScore} pkt`,
    },
];

// One promise about the account on every public page (docs/features/theory.md): it keeps
// results, and full theory study is opened by the learner's school, not by signing up.
export const ACCOUNT_PROMISE =
    'Konto zapisuje Twoje wyniki, pełną naukę teorii otwiera Twoja szkoła.';

// No freshness claim without a date and no "identical to the exam" (DESIGN.md §9):
// where the questions come from and what the test copies, said the same everywhere.
export const QUESTION_SOURCE =
    'Pytania pochodzą z urzędowego katalogu Ministerstwa Infrastruktury, z którego korzysta egzamin państwowy.';

export const EXAM_FORMAT =
    'Test ma format egzaminu państwowego: 32 pytania, 25 minut, punktacja jak na egzaminie.';
