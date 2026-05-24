import 'server-only';

import { api } from '@/server';

import { rawCourseReadinessSchema, type CourseReadiness } from '@/lib/course-readiness/schemas';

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
