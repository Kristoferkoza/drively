import { StatusBadge } from '@/components/entity';

import type {
    ReviewStatus,
    ReviewStatusLabelContext,
} from '@/lib/status/reviews';
import {
    getReviewStatusLabel,
    getReviewStatusVariant,
} from '@/lib/status/reviews';

interface ReviewStatusBadgeProps {
    status: ReviewStatus;
    context?: ReviewStatusLabelContext;
    showIcon?: boolean;
}

export const ReviewStatusBadge = ({
    status,
    context = 'school',
    showIcon = true,
}: ReviewStatusBadgeProps) => (
    <StatusBadge
        label={getReviewStatusLabel(status, context)}
        variant={getReviewStatusVariant(status)}
        showIcon={showIcon}
    />
);
