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
 * How an answer reads back to the learner in a feedback panel.
 *
 * A yes/no question used to come back as "YES - Tak", which says the same thing
 * twice and says half of it in the wrong language. For A/B/C the letter earns
 * its place: it is what the option button shows, so it is the fastest way back
 * to the row that was picked.
 */
export const describeAnswer = (
    label: string | null,
    answerKey?: string,
): string | null => {
    if (!label) return null;

    return answerKey && !isBinaryAnswer(answerKey)
        ? `${answerKey} - ${label}`
        : label;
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
