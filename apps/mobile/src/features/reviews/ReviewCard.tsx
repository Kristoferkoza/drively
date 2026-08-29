import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { ReportButton } from '@/features/moderation/ReportButton';
import { reportSchoolReview } from '@/features/moderation/api';
import { formatDate } from '@/lib/date';

import { StarRating } from './StarRating';
import { type Review } from './api';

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

export function ReviewCard({ review }: { review: Review }) {
    return (
        <Card className="gap-2">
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
        </Card>
    );
}
