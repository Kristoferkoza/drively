import type { QueryParams } from '@/server';

export interface SchoolLessonsParams {
    status?: string | string[];
    scope?: 'upcoming' | 'past';
    search?: string;
    term?: string;
    category?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    /** Narrows the list to lessons booked on one vehicle (QA-WEB-007). */
    vehicleUuid?: string;
    /** Narrows the list to one branch (AUD-03), never widens it. */
    branch?: string;
    limit?: number;
    offset?: number;
}

/**
 * The lessons list is filtered from a Polish URL, and this is where those
 * filters turn into the English names the backend reads
 * (docs/development/language-convention.md, "The API contract").
 *
 * It lives outside api.ts, which is server-only and therefore cannot be unit
 * tested - that is exactly how this function spent a while inverting the
 * boundary, renaming search/term/category back to szukaj/termin/kategoria on
 * the wire, unnoticed. A wrong name here is silent: the backend reads a param
 * it does not know as None and answers with an unfiltered list.
 */
export const buildLessonParams = (
    params: SchoolLessonsParams,
): QueryParams => ({
    status: params.status,
    scope: params.scope,
    search: params.search,
    term: params.term,
    category: params.category,
    enrollmentUuid: params.enrollmentUuid,
    drivingHourBalanceUuid: params.drivingHourBalanceUuid,
    vehicleUuid: params.vehicleUuid,
    branch: params.branch,
    limit: params.limit,
    offset: params.offset,
});
