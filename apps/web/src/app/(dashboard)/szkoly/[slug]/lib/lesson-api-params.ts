import type { QueryParams } from '@/server';

export interface SchoolLessonsParams {
    status?: string | string[];
    scope?: 'upcoming' | 'past' | 'settlement';
    search?: string;
    term?: string;
    category?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
    /** Narrows the list to lessons booked on one vehicle. */
    vehicleUuid?: string;
    /** Narrows the list to one instructor (their user uuid), never past the reader's scope. */
    instructorUuid?: string;
    /** Narrows the list to one branch, never widens it. */
    branch?: string;
    limit?: number;
    offset?: number;
}

// Where the Polish URL filters become the English names the backend reads. It
// lives outside `api.ts`, which is server-only and cannot be unit tested. A wrong
// name here is silent, because the backend reads an unknown param as None.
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
    instructorUuid: params.instructorUuid,
    branch: params.branch,
    limit: params.limit,
    offset: params.offset,
});
