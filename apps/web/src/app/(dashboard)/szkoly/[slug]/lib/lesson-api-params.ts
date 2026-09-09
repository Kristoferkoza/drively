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

// The lessons list is filtered from a Polish URL, and this is where those
// filters become the English names the backend reads. It lives outside api.ts,
// which is server-only and therefore cannot be unit tested: that is how this
// function spent a while inverting the boundary unnoticed. A wrong name here is
// silent, because the backend reads an unknown param as None.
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
