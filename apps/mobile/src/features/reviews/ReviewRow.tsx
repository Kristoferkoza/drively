import { View } from 'react-native';

import { Badge, Text } from '@/components/ui';
import { ReportButton } from '@/features/moderation/ReportButton';
import { reportSchoolReview } from '@/features/moderation/api';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';

import { StarRating } from './StarRating';
import { type Review } from './api';

// One review as a row rather than a card: the comment is a paragraph, and a
// paragraph inside a rounded box on a phone is mostly padding.
//
// Non-public statuses get a badge so staff see moderation state; a public
// review carries no badge. Parity with web lib/status/reviews.ts (L26-DS-07):
// PENDING -> pending, HIDDEN -> warning.
const STATUS_VARIANT: Record<
    Exclude<Review['status'], 'PUBLIC'>,
    'pending' | 'warning'
> = {
    PENDING: 'pending',
    HIDDEN: 'warning',
};

export function ReviewRow({
    review,
    first = false,
    last = false,
}: {
    review: Review;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    return (
        <View
            className={cn(
                'gap-2 border-b border-border bg-card px-5 py-4',
                first && 'border-t',
                last && 'border-b-0',
            )}
        >
            <View className="flex-row items-start gap-2">
                <View className="flex-1">
                    <Text weight="bold">{review.authorName}</Text>
                    <Text className="text-caption text-muted-foreground">
                        {`${formatDate(review.date)} · ${review.categoryName}`}
                    </Text>
                </View>
                {review.status !== 'PUBLIC' && (
                    <Badge variant={STATUS_VARIANT[review.status]}>
                        {review.statusLabel}
                    </Badge>
                )}
            </View>

            <StarRating value={review.rating} />

            {review.comment && (
                <Text className="text-dense">{review.comment}</Text>
            )}

            {review.status === 'PUBLIC' && (
                <ReportButton
                    onReport={(reason) =>
                        reportSchoolReview(review.uuid, reason)
                    }
                />
            )}
        </View>
    );
}
