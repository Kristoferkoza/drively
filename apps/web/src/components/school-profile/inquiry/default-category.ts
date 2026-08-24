/**
 * Which category, if any, the inquiry form should preselect (QA-WEB-047).
 *
 * A queue entry already names its category through the offer it stands next
 * to, so asking again would only create a way for the two to disagree
 * (`docs/features/student-leads.md:44-46`). A plain inquiry auto-selects only
 * when the school teaches exactly one category, mirroring the guard
 * `CoursePricingSection.tsx` already uses for the same choice. With more than
 * one category, preselecting the first would name a category nobody asked
 * about and silently misroute the office's callback.
 */
export const resolveDefaultInquiryCategory = (
    categories: string[],
    isWaitingList: boolean,
): string => {
    if (isWaitingList) return '';
    return categories.length === 1 ? categories[0] : '';
};
