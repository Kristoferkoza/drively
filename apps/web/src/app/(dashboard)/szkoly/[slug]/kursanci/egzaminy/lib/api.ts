import 'server-only';

import {
    parseApiMutationResponse,
    type ApiMutationResult,
} from '@/lib/api-errors';
import {
    rawCourseExamExaminerOptionsResponseSchema,
    rawCourseExamListResponseSchema,
    rawCourseExamSchema,
    rawCourseExamStudentOptionsResponseSchema,
    type CourseExam,
    type CourseExamExaminerOption,
    type CourseExamListResponse,
    type CourseExamStudentOption,
    type CourseExamWriteInput,
} from '@/lib/course-exams/schemas';
import { api, queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import type { SchoolCourseExamsParams } from './types';

export const getSchoolCourseExams = async (
    schoolSlug: string,
    params: SchoolCourseExamsParams,
): Promise<CourseExamListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipExams.format({ schoolSlug }),
        rawCourseExamListResponseSchema,
        { params },
    );
};

export const getSchoolCourseExamExaminerOptions = async (
    schoolSlug: string,
): Promise<CourseExamExaminerOption[]> => {
    return queryRequired(
        schoolsApiPaths.membershipExamExaminerOptions.format({ schoolSlug }),
        rawCourseExamExaminerOptionsResponseSchema,
    );
};

export const getSchoolCourseExamStudentOptions = async (
    schoolSlug: string,
): Promise<CourseExamStudentOption[]> => {
    return queryRequired(
        schoolsApiPaths.membershipExamStudentOptions.format({ schoolSlug }),
        rawCourseExamStudentOptionsResponseSchema,
    );
};

const toExamPayload = (
    input: CourseExamWriteInput,
): Record<string, unknown> => ({
    enrollmentUuid: input.enrollmentUuid,
    examKind: input.examKind,
    examType: input.examType,
    status: input.status,
    scheduledAt: input.scheduledAt || null,
    theoryPoints: input.theoryPoints ?? null,
    practicePassed: input.practicePassed ?? null,
    resultNote: input.resultNote ?? '',
    examinerUuid: input.examinerUuid || null,
    courseScope: input.courseScope ?? '',
    // Absent on create (no prior row to conflict with); JSON.stringify
    // drops the key entirely when undefined, so the backend's optional field
    // sees nothing sent, exactly as it did before this field existed.
    ...(input.expectedUpdatedAt
        ? { expectedUpdatedAt: input.expectedUpdatedAt }
        : {}),
});

type CourseExamMutationResult = ApiMutationResult<CourseExam>;

const parseCourseExamMutationResponse = (
    response: Response,
    fallback: string,
): Promise<CourseExamMutationResult> => {
    return parseApiMutationResponse(
        response,
        (raw) => rawCourseExamSchema.parse(raw),
        fallback,
    );
};

export const createSchoolCourseExamService = async (
    input: CourseExamWriteInput & { schoolSlug: string },
): Promise<CourseExamMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipExams.format({
            schoolSlug: input.schoolSlug,
        }),
        toExamPayload(input),
    );

    return parseCourseExamMutationResponse(
        response,
        'Nie udało się dodać egzaminu.',
    );
};

export const updateSchoolCourseExamService = async (
    input: CourseExamWriteInput & { schoolSlug: string; examUuid: string },
): Promise<CourseExamMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipExam.format({
            schoolSlug: input.schoolSlug,
            examUuid: input.examUuid,
        }),
        toExamPayload(input),
    );

    return parseCourseExamMutationResponse(
        response,
        'Nie udało się zaktualizować egzaminu.',
    );
};
