/** Binary answers show as icons rather than plain letters. */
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

// A yes/no question came back as YES plus Tak, the same thing twice and half of
// it in the wrong language. For A/B/C the letter earns its place: it is what the
// option button shows.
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
