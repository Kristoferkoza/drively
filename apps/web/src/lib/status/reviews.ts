import { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export const reviewStatusSchema = z.enum(['PENDING', 'PUBLIC', 'HIDDEN']);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;
export type ReviewStatusLabelContext = 'school' | 'course';

interface ReviewPresentation extends StatusPresentation {
    /** Plural form, for a filter chip naming a group of reviews. */
    pluralLabel: string;
    /** For the learner's own review, where the bare status says neither who waits nor why. */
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
        // Not public to the learner yet: the school search is off in the pilot.
        courseLabel: 'Dodana',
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
