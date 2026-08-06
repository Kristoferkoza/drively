import { Badge } from '@/components/ui/badge';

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
    <Badge variant={getReviewStatusVariant(status)} showIcon={showIcon}>
        {getReviewStatusLabel(status, context)}
    </Badge>
);
