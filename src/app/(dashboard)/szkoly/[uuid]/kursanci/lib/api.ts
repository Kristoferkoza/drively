import 'server-only';

import {
    rawCourseReadinessSchema,
    type CourseReadiness,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { api, query, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolStudentDetailSchema,
    rawSchoolStudentsResponseSchema,
    type SchoolStudentDetail,
    type SchoolStudentsResponse,
} from './schemas';
import type { SchoolStudentsParams } from './types';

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
    return queryRequired(
        schoolsApiPaths.membershipStudents.format({ schoolUuid }),
        rawSchoolStudentsResponseSchema,
        { params: buildSchoolStudentsParams(params) },
    );
};

export const getSchoolStudent = async (
    schoolUuid: string,
    courseUuid: string,
): Promise<SchoolStudentDetail | null> => {
    return query(
        schoolsApiPaths.membershipStudent.format({
            schoolUuid,
            courseUuid,
        }),
        rawSchoolStudentDetailSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getSchoolStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
): Promise<CourseReadiness | null> => {
    return query(
        schoolsApiPaths.membershipStudentReadiness.format({
            schoolUuid,
            courseUuid,
        }),
        rawCourseReadinessSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const updateSchoolStudentReadiness = async (
    schoolUuid: string,
    courseUuid: string,
    input: CourseReadinessUpdateInput,
): Promise<CourseReadiness | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentReadiness.format({
            schoolUuid,
            courseUuid,
        }),
        input,
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_READINESS_UPDATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseReadinessSchema.parse(raw);
};
