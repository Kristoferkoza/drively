import { formatDate, formatDateTime } from '@/utils/date';

import { COURSE_STATUS_ORDER } from './constants';
import type { StudentCourse } from './schemas';

export const sortStudentCourses = (courses: StudentCourse[]): StudentCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });

export const clampPercent = (value: number): number => {
    if (Number.isNaN(value)) return 0;
    if (value < 0) return 0;
    if (value > 100) return 100;
    return value;
};

export const progressPercent = (done: number, required: number): number => {
    if (!required || required <= 0) return 0;
    return clampPercent(Math.round((done / required) * 100));
};

export const formatDateLabel = (date?: Date | null): string =>
    date ? formatDate(date) : '—';

export const formatDateTimeLabel = (date?: Date | null): string =>
    date ? formatDateTime(date) : '—';
