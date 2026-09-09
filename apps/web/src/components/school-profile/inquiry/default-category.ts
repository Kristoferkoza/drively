// A queue entry takes its category from the offer it stands next to. A plain
// inquiry auto-selects only for a school teaching one category: preselecting the
// first of several would misroute the callback.
export const resolveDefaultInquiryCategory = (
    categories: string[],
    isWaitingList: boolean,
): string => {
    if (isWaitingList) return '';
    return categories.length === 1 ? categories[0] : '';
};
