import type { BadgeVariant } from '@/components/ui/badge';

export type ReviewStatus = 'PENDING' | 'PUBLIC' | 'HIDDEN';
export type ReviewStatusLabelContext = 'school' | 'course';

/**
 * Returns a user-facing label for a review visibility status.
 */
export const getReviewStatusLabel = (
    status: ReviewStatus,
    context: ReviewStatusLabelContext = 'school',
): string => {
    switch (status) {
        case 'PENDING':
            return context === 'course'
                ? 'Oczekuje na moderację'
                : 'Oczekująca';
        case 'HIDDEN':
            return 'Ukryta';
        case 'PUBLIC':
            return 'Publiczna';
        default:
            return status;
    }
};

/**
 * Returns a plural label for review status filters.
 */
export const getReviewStatusFilterLabel = (status: ReviewStatus): string => {
    switch (status) {
        case 'PENDING':
            return 'Oczekujące';
        case 'HIDDEN':
            return 'Ukryte';
        case 'PUBLIC':
            return 'Publiczne';
        default:
            return status;
    }
};

/**
 * Returns a badge variant for a review visibility status.
 */
export const getReviewStatusVariant = (status: ReviewStatus): BadgeVariant => {
    switch (status) {
        case 'PENDING':
            return 'pending';
        case 'HIDDEN':
            return 'warning';
        case 'PUBLIC':
            return 'success';
        default:
            return 'secondary';
    }
};
