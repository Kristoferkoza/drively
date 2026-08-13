import { COURSE_STATUS_ORDER } from './constants';
import type { StudentCourse } from './schemas';

export const sortStudentCourses = (courses: StudentCourse[]): StudentCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });
