export type TheoryQuestionScope = 'basic' | 'specialist';

export const theoryQuestionScopeLabels: Record<TheoryQuestionScope, string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

interface TheoryQuestionWithOptions<TAnswer extends string> {
    options: Array<{
        key: TAnswer;
        label: string;
    }>;
}

/**
 * Returns an answer label for feedback panels. Falls back to the raw key when
 * the backend omits an option label, and to a stable empty-answer label when
 * the user has not selected anything.
 */
export const getTheoryQuestionAnswerLabel = <TAnswer extends string>(
    question: TheoryQuestionWithOptions<TAnswer>,
    key: TAnswer | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};
