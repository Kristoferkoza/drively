/**
 * Format of the Polish state theory exam. It is identical for every licence
 * category (only the content of the 12 specialist questions differs by
 * category), per para. 19 of the regulation Dz.U. 2023 poz. 2659. Mirrors the
 * backend blueprint in apps/backend/apps/theory/constants.py
 * (EXAM_SESSION_BLUEPRINT). These are stable legal constants, so the marketing
 * pages read them from one place instead of retyping the numbers in every
 * string, and nothing fetches them at runtime.
 */
export const theoryExamFacts = {
    totalQuestions: 32,
    timeLimitMinutes: 25,
    passScore: 68,
    maxScore: 74,
} as const;

/**
 * The three-stat row rendered inside the ExamPreview illustration (units are
 * grammar-invariant, so interpolating the numbers here is safe). Prose that
 * counts questions is left literal on purpose: Polish inflects nouns after a
 * numeral, which a plain interpolation cannot get right.
 */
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
