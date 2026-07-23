import 'server-only';

import {
    parseApiMutationResponse,
    type ApiMutationResult,
} from '@/lib/api-errors';
import {
    rawCourseExamListResponseSchema,
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamListResponse,
    type CourseExamWriteInput,
} from '@/lib/course-exams/schemas';
import { api, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import type { SchoolCourseExamsParams } from './types';

const buildSchoolCourseExamsParams = ({
    search,
    category,
    examKind,
    examType,
    status,
    scheduledFrom,
    scheduledTo,
    sortBy,
    limit,
    offset,
}: SchoolCourseExamsParams): QueryParams => ({
    search,
    category,
    examKind,
    examType,
    status,
    scheduledFrom,
    scheduledTo,
    sortBy,
    limit,
    offset,
});

export const getSchoolCourseExams = async (
    schoolSlug: string,
    params: SchoolCourseExamsParams,
): Promise<CourseExamListResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipExams.format({ schoolSlug }),
        rawCourseExamListResponseSchema,
        { params: buildSchoolCourseExamsParams(params) },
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
