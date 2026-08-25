import { getLicenseEligibilityUnavailableReason } from '@/lib/category';

import type { SchoolCourse } from './schemas';

export const SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE =
    'Ta szkoła nie może teraz przyjmować płatności online. Skontaktuj się ze szkołą, aby zapisać się na kurs.';

/**
 * QA-WEB-083. Whether the course can be sold at all right now, regardless of
 * who is asking. A school that cannot take money, or an offer with no seats
 * left, refuses everyone the same way, which makes this safe to show to an
 * anonymous visitor with no profile yet, unlike an eligibility requirement
 * (age, category), which depends on knowing who is asking.
 */
export const getCourseSaleBlockedReason = (
    course: Pick<SchoolCourse, 'seatsLeft' | 'schoolAcceptsPayments'>,
): string | null => {
    if (course.seatsLeft === 0) {
        return 'Brak wolnych miejsc w tej ofercie. Zapytaj szkołę o najbliższy termin.';
    }

    if (!course.schoolAcceptsPayments) {
        return SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE;
    }

    return null;
};

/**
 * QA-WEB-083. The seller-account-active check used to live only inside the
 * final enrollment call, so a visitor could pick a variant, theory mode and
 * add-ons for a school that cannot take money and only find that out after
 * the last click of checkout. Both the signed-in offer page and the checkout
 * page call this before enabling their pay action, the same way L26-MKT-04
 * already stops a sold-out offer here instead of letting checkout refuse it.
 */
export const getCoursePurchaseUnavailableReason = (
    course: SchoolCourse,
): string | null => {
    const saleBlockedReason = getCourseSaleBlockedReason(course);
    if (saleBlockedReason) return saleBlockedReason;

    if (course.requirements.canStartCourse) {
        return null;
    }

    return getLicenseEligibilityUnavailableReason(course.requirements);
};
