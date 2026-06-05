import 'server-only';

import {
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamWriteInput,
} from '@/lib/course-exams/schemas';
import {
    rawCourseDocumentSchema,
    rawCourseReadinessSchema,
    type CourseDocument,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import { api, query } from '@/server';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';

import {
    rawCourseReviewSchema,
    rawMyCourseSchema,
    rawMyCoursesSchema,
    type CourseReview,
    type MyCourse,
} from './schemas';

export const getMyCourses = async (): Promise<MyCourse[]> => {
    return query(myCoursesApiPaths.list.format(), rawMyCoursesSchema, {
        fallback: [],
        fallbackStatuses: [401, 403, 404],
    });
};

export const getMyCourse = async (uuid: string): Promise<MyCourse | null> => {
    return query(
        myCoursesApiPaths.detail.format({ courseUuid: uuid }),
        rawMyCourseSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const getMyCourseReadiness = async (
    uuid: string,
): Promise<CourseReadiness | null> => {
    return query(
        myCoursesApiPaths.readiness.format({ courseUuid: uuid }),
        rawCourseReadinessSchema,
        { nullableStatuses: [401, 403, 404] },
    );
};

export const createMyCourseStateExam = async (
    uuid: string,
    input: Omit<
        CourseExamWriteInput,
        'schoolUuid' | 'examUuid' | 'enrollmentUuid'
    >,
): Promise<CourseExam | null> => {
    const payload: Record<string, unknown> = {
        examKind: input.examKind,
        examType: input.examType,
        status: input.status,
        scheduledAt: input.scheduledAt || null,
        theoryPoints: input.theoryPoints ?? null,
        practicePassed: input.practicePassed ?? null,
        resultNote: input.resultNote ?? '',
    };
    const response = await api.post(
        myCoursesApiPaths.exams.format({ courseUuid: uuid }),
        payload,
    );
    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return null;
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_EXAM_CREATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseExamSchema.parse(raw);
};

export const uploadMyCourseDocumentFile = async (
    courseUuid: string,
    documentUuid: string,
    formData: FormData,
): Promise<CourseDocument | null> => {
    const response = await api.postForm(
        myCoursesApiPaths.documentUpload.format({
            courseUuid,
            documentUuid,
        }),
        formData,
    );

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return null;
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_DOCUMENT_UPLOAD_FAILED');
    }

    const raw = await response.json();
    return rawCourseDocumentSchema.parse(raw);
};

export interface CourseReviewCreateInput {
    rating: number;
    comment: string;
}

export interface CourseReviewMutationResult {
    review: CourseReview | null;
    errorMessage?: string;
}

const extractApiErrorMessage = async (
    response: Response,
): Promise<string | undefined> => {
    try {
        const payload = await response.json();
        if (typeof payload?.detail === 'string') return payload.detail;
        if (
            Array.isArray(payload?.nonFieldErrors) &&
            typeof payload.nonFieldErrors[0] === 'string'
        ) {
            return payload.nonFieldErrors[0];
        }
        if (
            Array.isArray(payload?.non_field_errors) &&
            typeof payload.non_field_errors[0] === 'string'
        ) {
            return payload.non_field_errors[0];
        }
        if (
            Array.isArray(payload?.rating) &&
            typeof payload.rating[0] === 'string'
        ) {
            return payload.rating[0];
        }
        if (
            Array.isArray(payload?.comment) &&
            typeof payload.comment[0] === 'string'
        ) {
            return payload.comment[0];
        }
    } catch {
        return undefined;
    }
    return undefined;
};

export const createMyCourseReview = async (
    courseUuid: string,
    input: CourseReviewCreateInput,
): Promise<CourseReviewMutationResult> => {
    const payload: Record<string, unknown> = {
        rating: input.rating,
        comment: input.comment,
    };

    const response = await api.post(
        myCoursesApiPaths.review.format({ courseUuid }),
        payload,
    );

    if (
        response.status === 400 ||
        response.status === 403 ||
        response.status === 404
    ) {
        return {
            review: null,
            errorMessage: await extractApiErrorMessage(response),
        };
    }
    if (!response.ok) {
        throw new Error('MY_COURSE_REVIEW_CREATE_FAILED');
    }

    const raw = await response.json();
    return { review: rawCourseReviewSchema.parse(raw) };
};
