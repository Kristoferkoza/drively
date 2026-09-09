import { getLicenseEligibilityUnavailableReason } from '@/lib/category';

import type { SchoolCourse } from './schemas';

export const SCHOOL_PAYMENTS_UNAVAILABLE_MESSAGE =
    'Ta szkoła nie może teraz przyjmować płatności online. Skontaktuj się ze szkołą, aby zapisać się na kurs.';

/** Refuses everyone the same way, unlike an eligibility rule, so an anonymous visitor may see it. */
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

/** Both the offer page and the checkout call this before enabling their pay action. */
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
