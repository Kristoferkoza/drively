// Format of the Polish state theory exam, identical for every category: only the
// 12 specialist questions differ. Mirrors the backend blueprint. Stable legal
// constants, so nothing fetches them at runtime.
export const theoryExamFacts = {
    totalQuestions: 32,
    timeLimitMinutes: 25,
    passScore: 68,
    maxScore: 74,
} as const;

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
