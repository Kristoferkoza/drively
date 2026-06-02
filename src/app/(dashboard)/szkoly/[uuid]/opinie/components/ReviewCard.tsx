import { ReviewCard as SharedReviewCard } from '@/components/reviews/ReviewCard';

import type { SchoolReview } from '../lib/schemas';
import { ReviewVisibilityBadge } from './ReviewVisibilityBadge';

const EMPTY_COMMENT_LABEL = 'Autor opinii nie dodał komentarza.';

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
        emptyCommentLabel={EMPTY_COMMENT_LABEL}
        statusSlot={<ReviewVisibilityBadge status={review.status} />}
    />
);
