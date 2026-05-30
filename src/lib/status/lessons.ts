import type { BadgeVariant } from '@/components/ui/badge';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';

/**
 * Returns a user-facing label for a lesson status.
 */
export const getLessonStatusLabel = (status: WorkLessonStatus): string => {
    switch (status) {
        case 'scheduled':
            return 'Zaplanowana';
        case 'completed':
            return 'Zakończona';
        case 'cancelled':
            return 'Odwołana';
        default:
            return status;
    }
};

/**
 * Returns a shorter label for compact lesson status badges.
 */
export const getCompactLessonStatusLabel = (
    status: WorkLessonStatus,
): string => {
    switch (status) {
        case 'scheduled':
            return 'Zaplanowane';
        case 'completed':
            return 'Zakończone';
        case 'cancelled':
            return 'Odwołane';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a lesson status.
 */
export const getLessonStatusVariant = (
    status: WorkLessonStatus,
): BadgeVariant => {
    switch (status) {
        case 'scheduled':
            return 'pending';
        case 'completed':
            return 'success';
        case 'cancelled':
            return 'destructive';
        default:
            return 'secondary';
    }
};
