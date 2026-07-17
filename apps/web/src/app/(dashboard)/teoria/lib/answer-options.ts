export type TheoryAnswerKey = 'YES' | 'NO' | 'A' | 'B' | 'C';

/**
 * Returns true for binary theory answers that should be displayed as icons
 * instead of plain text letters.
 */
export const isBinaryAnswer = (answerKey: string): boolean =>
    answerKey === 'YES' || answerKey === 'NO';

/**
 * Converts answer keys to labels that are readable in summaries and feedback.
 */
export const getReadableAnswer = (answer: string | null): string => {
    if (!answer) return 'Brak odpowiedzi';

    if (answer === 'YES') return 'Tak';

    if (answer === 'NO') return 'Nie';

    return answer;
};

/**
 * Returns the short title used in review lists for answer variants.
 */
export const getAnswerTitle = (answer: string): string => {
    if (isBinaryAnswer(answer)) {
        return getReadableAnswer(answer);
    }

    return `Wariant ${answer}`;
};
