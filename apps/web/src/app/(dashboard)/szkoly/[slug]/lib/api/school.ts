import 'server-only';

import { cache } from 'react';

import {
    rawInstructorAvailabilityProfileSchema,
    rawSchoolAvailabilitySchema,
    type InstructorAvailabilityProfile,
    type SchoolAvailability,
} from '@/lib/availability';
import {
    rawDrivingLessonListResponseSchema,
    rawLessonAvailableSlotsResponseSchema,
    rawLessonSchedulingOptionsSchema,
    type DrivingLessonListResponse,
    type LessonAvailableSlotsResponse,
    type LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { query, queryOrForbidden, type Forbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    buildOperationsInboxParams,
    type OperationsInboxParams,
} from '../../operacje/lib/operations-inbox-params';
import {
    rawOperationsInboxResponseSchema,
    type OperationsInboxResponse,
} from '../../operacje/lib/schemas';
import {
    buildLessonParams,
    type SchoolLessonsParams,
} from '../lesson-api-params';
import { schoolDetails, type SchoolDetails } from '../schemas';
import {
    rawSchoolCalendarInstructorPreferencesSchema,
    rawSchoolCalendarRangeSchema,
    type SchoolCalendarInstructorPreferences,
    type SchoolCalendarRange,
} from '../schemas/calendar';
import {
    rawSchoolDashboardSchema,
    type SchoolDashboardData,
} from '../schemas/dashboard';

const EMPTY_LESSONS_RESPONSE: DrivingLessonListResponse = {
    items: [],
    totalCount: 0,
};

// Wrapped in `cache` because the layout and the page both need it in one pass.
// Next's own fetch memoisation does not catch it: `api.get` stamps each call with
// a fresh correlation id, which makes the two non-identical.
export const getWorkSchoolDetails = cache(
    async (uuid: string): Promise<SchoolDetails | null> => {
        return query(
            schoolsApiPaths.membership.format({ schoolSlug: uuid }),
            schoolDetails,
            { nullableStatuses: [403, 404] },
        );
    },
);

export const getSchoolDashboard = async (
    uuid: string,
): Promise<SchoolDashboardData | null> => {
    return query(
        schoolsApiPaths.membershipDashboard.format({ schoolSlug: uuid }),
        rawSchoolDashboardSchema,
        { nullableStatuses: [403, 404] },
    );
};

// A 403 comes back as FORBIDDEN rather than an empty inbox: an instructor
// without the office capability must see "no access", not the lie "no cases".
export const getSchoolOperationsInbox = async (
    uuid: string,
    params: OperationsInboxParams = {},
): Promise<OperationsInboxResponse | Forbidden | null> => {
    return queryOrForbidden(
        schoolsApiPaths.membershipOperationsInbox.format({ schoolSlug: uuid }),
        rawOperationsInboxResponseSchema,
        {
            nullableStatuses: [404],
            params: buildOperationsInboxParams(params),
        },
    );
};

type SchoolCalendarRangeParams = {
    dateFrom: string;
    dateTo: string;
    instructorUuid?: string;
};

type InstructorPreferencesParams = {
    instructorUuid?: string;
};

type SchoolLessonAvailableSlotsParams = {
    instructorUuid: string;
    dateFrom: string;
    dateTo?: string;
    durationMinutes?: number;
    stepMinutes?: number;
    vehicleUuid?: string;
    enrollmentUuid?: string;
    drivingHourBalanceUuid?: string;
};

export const getSchoolCalendarRange = async (
    uuid: string,
    params: SchoolCalendarRangeParams,
): Promise<SchoolCalendarRange | Forbidden | null> => {
    // A refusal is not an absence. The backend turns down a reader whose access
    // reaches no instructor's calendar, and folding that into `null` gave them
    // "not found": neither that the page exists nor what their access is missing.
    return queryOrForbidden(
        schoolsApiPaths.membershipCalendarRange.format({ schoolSlug: uuid }),
        rawSchoolCalendarRangeSchema,
        {
            params,
            nullableStatuses: [404],
        },
    );
};

export const getSchoolCalendarInstructorPreferences = async (
    uuid: string,
    params: InstructorPreferencesParams = {},
): Promise<SchoolCalendarInstructorPreferences | null> => {
    return query(
        schoolsApiPaths.membershipCalendarInstructorPreferences.format({
            schoolSlug: uuid,
        }),
        rawSchoolCalendarInstructorPreferencesSchema,
        {
            params,
            nullableStatuses: [403, 404],
        },
    );
};

export const getSchoolLessons = async (
    uuid: string,
    params: SchoolLessonsParams = {},
): Promise<DrivingLessonListResponse> => {
    return query(
        schoolsApiPaths.membershipLessons.format({ schoolSlug: uuid }),
        rawDrivingLessonListResponseSchema,
        {
            params: buildLessonParams(params),
            fallback: EMPTY_LESSONS_RESPONSE,
            fallbackStatuses: [403, 404],
        },
    );
};

export const getSchoolLessonSchedulingOptions = async (
    uuid: string,
    category?: string,
): Promise<LessonSchedulingOptions | null> => {
    return query(
        schoolsApiPaths.membershipLessonOptions.format({
            schoolSlug: uuid,
        }),
        rawLessonSchedulingOptionsSchema,
        {
            params: category ? { category } : undefined,
            nullableStatuses: [403, 404],
        },
    );
};

export const getSchoolLessonAvailableSlots = async (
    uuid: string,
    params: SchoolLessonAvailableSlotsParams,
): Promise<LessonAvailableSlotsResponse | null> => {
    return query(
        schoolsApiPaths.membershipLessonAvailableSlots.format({
            schoolSlug: uuid,
        }),
        rawLessonAvailableSlotsResponseSchema,
        {
            params,
            nullableStatuses: [403, 404],
        },
    );
};

export const getSchoolAvailability = async (
    uuid: string,
): Promise<SchoolAvailability | null> => {
    return query(
        schoolsApiPaths.membershipAvailability.format({ schoolSlug: uuid }),
        rawSchoolAvailabilitySchema,
        { nullableStatuses: [403, 404] },
    );
};

export const getMyInstructorAvailability = async (
    uuid: string,
): Promise<InstructorAvailabilityProfile | null> => {
    return query(
        schoolsApiPaths.membershipOwnAvailability.format({ schoolSlug: uuid }),
        rawInstructorAvailabilityProfileSchema,
        { nullableStatuses: [403, 404] },
    );
};
