import 'server-only';

import { rawCourseReadinessSchema, type CourseReadiness } from '@/lib/course-readiness/schemas';
import { api, type QueryParams } from '@/server';

import {
    rawSchoolStudentDetailSchema,
    rawSchoolStudentsResponseSchema,
    type SchoolStudentDetail,
    type SchoolStudentsResponse,
} from './schemas';

export interface SchoolStudentsParams {
    search?: string;
    category?: string;
    status?: string;
    instructor?: string;
    paymentStatus?: string;
    progress?: string;
    sortBy?: string;
    limit: number;
    offset: number;
}

const buildSchoolStudentsParams = ({
    search,
    category,
    status,
    instructor,
    paymentStatus,
    progress,
    sortBy,
    limit,
    offset,
}: SchoolStudentsParams): QueryParams => ({
    search,
    category,
    status,
    instructor,
    paymentStatus,
    progress,
    sortBy,
    limit,
    offset,
});

export const getSchoolStudents = async (
    schoolUuid: string,
    params: SchoolStudentsParams,
): Promise<SchoolStudentsResponse> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/students/`,
        buildSchoolStudentsParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_STUDENTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolStudentsResponseSchema.parse(raw);
};

export const getSchoolStudent = async (
    schoolUuid: string,
    courseUuid: string,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/students/${courseUuid}/`,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawSchoolStudentDetailSchema.parse(raw);
};


export const getSchoolStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
): Promise<CourseReadiness | null> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/students/${courseUuid}/readiness/`,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_READINESS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawCourseReadinessSchema.parse(raw);
};

export const updateSchoolStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
    input: Record<string, unknown>,
): Promise<CourseReadiness | null> => {
    const response = await api.patch(
        `/api/v1/schools/memberships/${schoolUuid}/students/${courseUuid}/readiness/`,
        input,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_READINESS_UPDATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseReadinessSchema.parse(raw);
};
