import type { CourseStatus } from './schemas';

export const COURSE_STATUS_ORDER: Record<CourseStatus, number> = {
    ACTIVE: 0,
    SUSPENDED: 1,
    INACTIVE: 2,
};
