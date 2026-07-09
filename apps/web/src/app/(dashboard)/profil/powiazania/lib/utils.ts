import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { calculatePercent } from '@/lib/formatters/number';

import { COURSE_STATUS_ORDER } from './constants';
import type { StudentCourse } from './schemas';

export const sortStudentCourses = (courses: StudentCourse[]): StudentCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });

export const progressPercent = (done: number, required: number): number =>
    calculatePercent(done, required);

export const formatDateLabel = (date: Date | null): string => formatDate(date);

export const formatDateTimeLabel = (date: Date | null): string =>
    formatDateTime(date);
