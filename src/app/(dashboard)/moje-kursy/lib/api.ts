import 'server-only';

import { api } from '@/server';

import {
    rawCourseReadinessSchema,
    type CourseReadiness,
} from '@/lib/course-readiness/schemas';
import {
    rawCourseExamSchema,
    type CourseExam,
    type CourseExamWriteInput,
} from '@/lib/course-exams/schemas';

import {
    rawMyCourseSchema,
    rawMyCoursesSchema,
    type MyCourse,
} from './schemas';

export const getMyCourses = async (): Promise<MyCourse[]> => {
    const response = await api.get('/api/v1/schools/my-courses/');
    if (!response.ok) return [];

    const raw = await response.json();
    return rawMyCoursesSchema.parse(raw);
};

export const getMyCourse = async (uuid: string): Promise<MyCourse | null> => {
    const response = await api.get(`/api/v1/schools/my-courses/${uuid}/`);
    if (response.status === 404) return null;
    if (!response.ok) return null;

    const raw = await response.json();
    return rawMyCourseSchema.parse(raw);
};


export const getMyCourseReadiness = async (
    uuid: string,
): Promise<CourseReadiness | null> => {
    const response = await api.get(`/api/v1/schools/my-courses/${uuid}/readiness/`);
    if (response.status === 404) return null;
    if (!response.ok) return null;

    const raw = await response.json();
    return rawCourseReadinessSchema.parse(raw);
};


export const createMyCourseStateExam = async (
    uuid: string,
    input: Omit<CourseExamWriteInput, 'schoolUuid' | 'examUuid' | 'enrollmentUuid'>,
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
        `/api/v1/schools/my-courses/${uuid}/exams/`,
        payload,
    );
    if (response.status === 403 || response.status === 404) return null;
    if (!response.ok) {
        throw new Error('MY_COURSE_EXAM_CREATE_FAILED');
    }

    const raw = await response.json();
    return rawCourseExamSchema.parse(raw);
};
