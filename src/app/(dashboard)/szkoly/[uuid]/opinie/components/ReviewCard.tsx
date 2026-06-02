import { UserAvatar } from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatDate } from '@/utils/date';

import type { SchoolReview } from '../lib/schemas';
import { ReviewStars } from './ReviewStars';
import { ReviewVisibilityBadge } from './ReviewVisibilityBadge';

const EMPTY_COMMENT_LABEL = 'Autor opinii nie dodał komentarza.';

const getCategoryLabel = (review: SchoolReview) => {
    if (!review.categoryName) return `Kat. ${review.category}`;

    return `Kat. ${review.category} — ${review.categoryName}`;
};

interface ReviewCardContentProps {
    review: SchoolReview;
    compact?: boolean;
}

const ReviewCardContent = ({
    review,
    compact = false,
}: ReviewCardContentProps) => (
    <div className={cn('space-y-4', compact && 'space-y-3')}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 gap-3">
                <UserAvatar
                    avatarUrl={review.authorAvatarUrl ?? undefined}
                    fullName={review.authorName}
                />

                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className={cn('font-bold', compact && 'text-sm')}>
                            {review.authorName}
                        </h2>
                        <ReviewVisibilityBadge status={review.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <ReviewStars rating={review.rating} />
                        <span className="text-muted-foreground text-xs">
                            {formatDate(review.date, { long: true })}
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <Badge variant="secondary" showIcon={false} className="text-xs">
                    {getCategoryLabel(review)}
                </Badge>
            </div>
        </div>

        <p className="text-muted-foreground text-sm leading-relaxed">
            {review.comment.trim() || EMPTY_COMMENT_LABEL}
        </p>
    </div>
);

interface ReviewCardProps {
    review: SchoolReview;
    variant?: 'default' | 'compact';
    className?: string;
}

export const ReviewCard = ({
    review,
    variant = 'default',
    className,
}: ReviewCardProps) => {
    if (variant === 'compact') {
        return (
            <div className={cn('bg-card rounded-lg border p-3', className)}>
                <ReviewCardContent review={review} compact />
            </div>
        );
    }

    return (
        <Card className={className}>
            <CardContent className="p-4">
                <ReviewCardContent review={review} />
            </CardContent>
        </Card>
    );
};
