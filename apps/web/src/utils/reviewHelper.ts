import { formatCountPl } from './pluralizePl';

/**
 * Formats a review count, or says so when there are none at all.
 *
 * Zero is the only value that does not read as a count here: "0 opinii" is
 * grammatical but tells the reader less than "Brak opinii".
 */
export const formatReviewsCount = (count: number) => {
    if (Math.abs(Math.trunc(count)) === 0) return 'Brak opinii';

    return formatCountPl(count, {
        one: 'opinia',
        few: 'opinie',
        many: 'opinii',
    });
};
