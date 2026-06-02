import { ReviewCard as SharedReviewCard } from '@/components/reviews/ReviewCard';

import type { Review } from '../lib/schemas';

export const ReviewCard = ({ review }: { review: Review }) => (
    <SharedReviewCard review={review} />
);
