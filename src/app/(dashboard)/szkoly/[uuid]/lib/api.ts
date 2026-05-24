import 'server-only';

import { api, type QueryParamValue } from '@/server';
import {
    rawDrivingLessonsSchema,
    rawLessonSchedulingOptionsSchema,
    type DrivingLesson,
    type LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import {
    rawSchoolDashboardSchema,
    type SchoolDashboardData,
} from './dashboard-schemas';
import { schoolDetails, type SchoolDetails } from './schemas';

export const getWorkSchoolDetails = async (
    uuid: string,
): Promise<SchoolDetails | null> => {
    const response = await api.get(`/api/v1/schools/memberships/${uuid}/`);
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
        `/api/v1/schools/memberships/${uuid}/dashboard/`,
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

const buildLessonParams = (params: SchoolLessonsParams) => ({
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
): Promise<DrivingLesson[]> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${uuid}/lessons/`,
        buildLessonParams(params),
    );

    if (response.status === 403 || response.status === 404) return [];
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_LESSONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawDrivingLessonsSchema.parse(raw);
};


export const getSchoolLessonSchedulingOptions = async (
    uuid: string,
): Promise<LessonSchedulingOptions | null> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${uuid}/lessons/options/`,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('WORK_SCHOOL_LESSON_OPTIONS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawLessonSchedulingOptionsSchema.parse(raw);
};
