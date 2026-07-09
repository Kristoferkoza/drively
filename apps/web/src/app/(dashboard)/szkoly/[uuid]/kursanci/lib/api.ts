import 'server-only';

import {
    rawCourseReadinessSchema,
    type CourseReadiness,
    type CourseReadinessUpdateInput,
} from '@/lib/course-readiness/schemas';
import { api, query, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolPreferredInstructorQueueResponseSchema,
    rawSchoolStudentDetailSchema,
    rawSchoolStudentsResponseSchema,
    rawSchoolWaitingInstructorStudentsResponseSchema,
    rawStudentInstructorOptionsResponseSchema,
    type SchoolPreferredInstructorQueueResponse,
    type SchoolStudentDetail,
    type SchoolStudentsResponse,
    type SchoolWaitingInstructorStudentsResponse,
    type StudentInstructorAssignmentInput,
    type StudentInstructorOptionsResponse,
    type StudentInstructorProposalCancelInput,
    type StudentInstructorProposalInput,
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

export const getSchoolStudentsWaitingInstructor = async (
    schoolUuid: string,
    params: Pick<SchoolStudentsParams, 'limit' | 'offset'>,
): Promise<SchoolWaitingInstructorStudentsResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipStudentsWaitingInstructor.format({
            schoolUuid,
        }),
        rawSchoolWaitingInstructorStudentsResponseSchema,
        { params: { limit: params.limit, offset: params.offset } },
    );
};

export const getSchoolPreferredInstructorQueue = async (
    schoolUuid: string,
    instructorUuid: string,
    params: Pick<SchoolStudentsParams, 'limit' | 'offset'>,
): Promise<SchoolPreferredInstructorQueueResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipStudentsPreferredInstructorQueue.format({
            schoolUuid,
            instructorUuid,
        }),
        rawSchoolPreferredInstructorQueueResponseSchema,
        { params: { limit: params.limit, offset: params.offset } },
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

export const getSchoolStudentInstructorOptions = async (
    schoolUuid: string,
    courseUuid: string,
): Promise<StudentInstructorOptionsResponse | null> => {
    return query(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolUuid,
            courseUuid,
        }),
        rawStudentInstructorOptionsResponseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const updateSchoolStudentInstructor = async (
    input: StudentInstructorAssignmentInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructor.format({
            schoolUuid: input.schoolUuid,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid || null,
            note: input.note ?? '',
        },
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_INSTRUCTOR_UPDATE_FAILED');
    }

    const raw = await response.json();
    return rawSchoolStudentDetailSchema.parse(raw);
};

export const createSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.post(
        schoolsApiPaths.membershipStudentInstructorProposals.format({
            schoolUuid: input.schoolUuid,
            courseUuid: input.courseUuid,
        }),
        {
            instructorUuid: input.instructorUuid,
            reason: input.reason,
            message: input.message ?? '',
        },
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CREATE_FAILED');
    }

    const raw = await response.json();
    return rawSchoolStudentDetailSchema.parse(raw);
};

export const cancelSchoolStudentInstructorProposal = async (
    input: StudentInstructorProposalCancelInput,
): Promise<SchoolStudentDetail | null> => {
    const response = await api.patch(
        schoolsApiPaths.membershipStudentInstructorProposalCancel.format({
            schoolUuid: input.schoolUuid,
            courseUuid: input.courseUuid,
            proposalUuid: input.proposalUuid,
        }),
        { note: input.note ?? '' },
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_STUDENT_INSTRUCTOR_PROPOSAL_CANCEL_FAILED');
    }

    const raw = await response.json();
    return rawSchoolStudentDetailSchema.parse(raw);
};
