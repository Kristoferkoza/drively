import 'server-only';

import {
    rawInstructorAvailabilityProfileSchema,
    rawSchoolAvailabilitySchema,
    type InstructorAvailabilityProfile,
    type SchoolAvailability,
} from '@/lib/availability';
import {
    rawDrivingLessonListResponseSchema,
    rawLessonSchedulingOptionsSchema,
    type DrivingLessonListResponse,
    type LessonSchedulingOptions,
} from '@/lib/lesson/schemas';
import { api, type QueryParamValue } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolDashboardSchema,
    type SchoolDashboardData,
} from './dashboard-schemas';
import { schoolDetails, type SchoolDetails } from './schemas';

export const getWorkSchoolDetails = async (
    uuid: string,
): Promise<SchoolDetails | null> => {
    const response = await api.get(
        schoolsApiPaths.membership.format({ schoolUuid: uuid }),
    );
    if (response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_DETAILS_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolDetails.parse(raw);
};

export const getSchoolDashboard = async (
    uuid: string,
): Promise<SchoolDashboardData | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipDashboard.format({ schoolUuid: uuid }),
    );
    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_DASHBOARD_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolDashboardSchema.parse(raw);
};

interface SchoolLessonsParams {
    status?: string | string[];
    scope?: 'upcoming' | 'past';
    search?: string;
    term?: string;
    category?: string;
    limit?: number;
    offset?: number;
}

const buildLessonParams = (params: SchoolLessonsParams) =>
    ({
        status: params.status,
        scope: params.scope,
        szukaj: params.search,
        termin: params.term,
        kategoria: params.category,
        limit: params.limit,
        offset: params.offset,
    }) satisfies Record<string, QueryParamValue | QueryParamValue[]>;

export const getSchoolLessons = async (
    uuid: string,
    params: SchoolLessonsParams = {},
): Promise<DrivingLessonListResponse> => {
    const response = await api.get(
        schoolsApiPaths.membershipLessons.format({ schoolUuid: uuid }),
        buildLessonParams(params),
    );

    if (response.status === 403 || response.status === 404) {
        return { items: [], totalCount: 0 };
    }
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_LESSONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawDrivingLessonListResponseSchema.parse(raw);
};

export const getSchoolLessonSchedulingOptions = async (
    uuid: string,
    category?: string,
): Promise<LessonSchedulingOptions | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipLessonOptions.format({
            schoolUuid: uuid,
        }),
        category ? { category } : undefined,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_LESSON_OPTIONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawLessonSchedulingOptionsSchema.parse(raw);
};

export const getSchoolAvailability = async (
    uuid: string,
): Promise<SchoolAvailability | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipAvailability.format({ schoolUuid: uuid }),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_AVAILABILITY_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolAvailabilitySchema.parse(raw);
};

export const getMyInstructorAvailability = async (
    uuid: string,
): Promise<InstructorAvailabilityProfile | null> => {
    const response = await api.get(
        schoolsApiPaths.membershipOwnAvailability.format({ schoolUuid: uuid }),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_MY_AVAILABILITY_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawInstructorAvailabilityProfileSchema.parse(raw);
};
