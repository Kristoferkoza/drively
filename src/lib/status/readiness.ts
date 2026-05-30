import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseReadinessItemStatus,
    CourseReadinessStatus,
} from '@/lib/course-readiness/schemas';

/**
 * Returns a badge variant for the overall course readiness status.
 */
export const getReadinessStatusVariant = (
    status: CourseReadinessStatus,
): BadgeVariant => {
    switch (status) {
        case 'READY_FOR_PRACTICAL_EXAM':
            return 'success';
        case 'MISSING_DOCUMENTS':
            return 'warning';
        case 'MISSING_LESSONS':
            return 'pending';
        case 'IN_PROGRESS':
            return 'primary';
        default:
            return 'secondary';
    }
};

/**
 * Returns a user-facing label for a readiness checklist item status.
 */
export const getReadinessItemStatusLabel = (
    status: CourseReadinessItemStatus,
): string => {
    switch (status) {
        case 'COMPLETED':
            return 'Spełnione';
        case 'MISSING':
            return 'Brakuje';
        case 'NOT_REQUIRED':
            return 'Niewymagane';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a readiness checklist item status.
 */
export const getReadinessItemStatusVariant = (
    status: CourseReadinessItemStatus,
): BadgeVariant => {
    switch (status) {
        case 'COMPLETED':
            return 'success';
        case 'MISSING':
            return 'warning';
        case 'NOT_REQUIRED':
            return 'secondary';
        default:
            return 'secondary';
    }
};
