/**
 * Polish pluralization for "opinia":
 *  - 1: "opinia"
 *  - 2-4 (except 12-14): "opinie"
 *  - others: "opinii"
 */
export const formatReviewsCount = (count: number) => {
    const n = Math.abs(Math.trunc(count));

    if (n === 0) return 'Brak opinii';
    if (n === 1) return `${count} opinia`;

    const lastTwo = n % 100;
    const last = n % 10;

    if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
        return `${count} opinie`;
    }

    return `${count} opinii`;
};
