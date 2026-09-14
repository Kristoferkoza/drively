import { formatCountPl } from './pluralize-pl';

/** Zero is the only value that does not read as a count: 0 opinii says less than Brak opinii. */
export const formatReviewsCount = (count: number) => {
    if (Math.abs(Math.trunc(count)) === 0) return 'Brak opinii';

    return formatCountPl(count, {
        one: 'opinia',
        few: 'opinie',
        many: 'opinii',
    });
};
