import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safeGet';

import type { StatusPresentation } from './presentation';

export type ReviewStatus = 'PENDING' | 'PUBLIC' | 'HIDDEN';
export type ReviewStatusLabelContext = 'school' | 'course';

interface ReviewPresentation extends StatusPresentation {
    /** Plural form, for a filter chip naming a group of reviews. */
    pluralLabel: string;
    /**
     * Wording for the learner looking at their own review, where "Oczekująca"
     * would not say who is waiting or for what. Falls back to `label`.
     */
    courseLabel?: string;
}

const REVIEW_STATUS: Record<ReviewStatus, ReviewPresentation> = {
    PENDING: {
        label: 'Oczekująca',
        pluralLabel: 'Oczekujące',
        courseLabel: 'Oczekuje na moderację',
        variant: 'pending',
    },
    HIDDEN: { label: 'Ukryta', pluralLabel: 'Ukryte', variant: 'warning' },
    PUBLIC: {
        label: 'Publiczna',
        pluralLabel: 'Publiczne',
        variant: 'success',
    },
};

export const getReviewStatusLabel = (
    status: ReviewStatus,
    context: ReviewStatusLabelContext = 'school',
): string => {
    const presentation = safeGet(REVIEW_STATUS, status);
    if (!presentation) return status;

    return context === 'course'
        ? (presentation.courseLabel ?? presentation.label)
        : presentation.label;
};

export const getReviewStatusFilterLabel = (status: ReviewStatus): string =>
    safeGet(REVIEW_STATUS, status)?.pluralLabel ?? status;

export const getReviewStatusVariant = (status: ReviewStatus): BadgeVariant =>
    safeGet(REVIEW_STATUS, status)?.variant ?? 'secondary';
