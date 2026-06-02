import { ReviewCard as SharedReviewCard } from '@/components/reviews/ReviewCard';

import type { SchoolReview } from '../lib/schemas';
import { ReviewVisibilityBadge } from './ReviewVisibilityBadge';

interface ReviewCardProps {
    review: SchoolReview;
    variant?: 'default' | 'compact';
    className?: string;
}

export const ReviewCard = ({
    review,
    variant = 'default',
    className,
}: ReviewCardProps) => (
    <SharedReviewCard
        review={review}
        variant={variant}
        className={className}
        statusSlot={<ReviewVisibilityBadge status={review.status} />}
    />
);
