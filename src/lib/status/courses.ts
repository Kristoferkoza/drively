import type { BadgeVariant } from '@/components/ui/badge';

export type CourseStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

/**
 * Returns a user-facing label for a course status.
 */
export const getCourseStatusLabel = (status: CourseStatus): string => {
    switch (status) {
        case 'ACTIVE':
            return 'Aktywny';
        case 'SUSPENDED':
            return 'Zawieszony';
        case 'INACTIVE':
            return 'Zakończony';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a course status.
 */
export const getCourseStatusVariant = (
    status: CourseStatus,
): BadgeVariant => {
    switch (status) {
        case 'ACTIVE':
            return 'success';
        case 'SUSPENDED':
            return 'warning';
        case 'INACTIVE':
            return 'default';
        default:
            return 'secondary';
    }
};

/**
 * Returns whether the course status should use the active visual treatment.
 */
export const isActiveCourseStatus = (status: CourseStatus): boolean =>
    status === 'ACTIVE';
