import 'server-only';

import { api, type QueryParams } from '@/server';
import {
    rawCourseExamListResponseSchema,
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamListResponse,
    type CourseExamWriteInput,
} from '@/lib/course-exams/schemas';

export interface SchoolCourseExamsParams {
    search?: string;
    category?: string;
    examKind?: string;
    examType?: string;
    status?: string;
    scheduledFrom?: string;
    scheduledTo?: string;
    sortBy?: string;
    limit: number;
    offset: number;
}

const getExamsPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/exams/`;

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
    schoolUuid: string,
    params: SchoolCourseExamsParams,
): Promise<CourseExamListResponse> => {
    const response = await api.get(
        getExamsPath(schoolUuid),
        buildSchoolCourseExamsParams(params),
    );

    if (!response.ok) {
        throw new Error('SCHOOL_EXAMS_FETCH_FAILED');
    }

    const raw = await response.json();
    return rawCourseExamListResponseSchema.parse(raw);
};

const toExamPayload = (input: CourseExamWriteInput): Record<string, unknown> => ({
    enrollmentUuid: input.enrollmentUuid,
    examKind: input.examKind,
    examType: input.examType,
    status: input.status,
    scheduledAt: input.scheduledAt || null,
    theoryPoints: input.theoryPoints ?? null,
    practicePassed: input.practicePassed ?? null,
    resultNote: input.resultNote ?? '',
});

export const createSchoolCourseExamService = async (
    input: CourseExamWriteInput & { schoolUuid: string },
): Promise<CourseExam | null> => {
    const response = await api.post(
        getExamsPath(input.schoolUuid),
        toExamPayload(input),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_EXAM_CREATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseExamSchema.parse(raw);
};

export const updateSchoolCourseExamService = async (
    input: CourseExamWriteInput & { schoolUuid: string; examUuid: string },
): Promise<CourseExam | null> => {
    const response = await api.patch(
        `${getExamsPath(input.schoolUuid)}${input.examUuid}/`,
        toExamPayload(input),
    );

    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('SCHOOL_EXAM_UPDATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseExamSchema.parse(raw);
};
