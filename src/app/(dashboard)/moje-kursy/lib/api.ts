import 'server-only';

import { api } from '@/server';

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
