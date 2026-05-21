import 'server-only';

import { api } from '@/server';
import { rawUserConnectionsSchema } from '@/app/(dashboard)/profil/powiazania/lib/schemas';
import { rawDrivingLessonsSchema } from '@/lib/lesson/schemas';

export const getMyCourses = async () => {
    const response = await api.get('/api/v1/schools/connections/');
    if (!response.ok) return [];

    const raw = await response.json();
    return rawUserConnectionsSchema.parse(raw).studentCourses;
};

export const getMyUpcomingLessons = async (limit = 1) => {
    const response = await api.get('/api/v1/schools/my-lessons/upcoming/', {
        limit,
    });
    if (!response.ok) return [];

    const raw = await response.json();
    return rawDrivingLessonsSchema.parse(raw);
};
