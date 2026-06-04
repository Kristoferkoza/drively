import type { ReactNode } from 'react';

import { UserAvatar } from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/formatters/date';

import { ReviewStars } from './ReviewStars';

export interface ReviewCardData {
    authorName: string;
    authorAvatarUrl: string | null;
    category: string;
    categoryName?: string | null;
    rating: number;
    date: Date;
    comment?: string | null;
}

interface ReviewCardProps<TReview extends ReviewCardData> {
    review: TReview;
    variant?: 'default' | 'compact';
    statusSlot?: ReactNode;
    className?: string;
}

const getCategoryLabel = (review: ReviewCardData) => {
    if (!review.categoryName) return `Kat. ${review.category}`;

    return `Kat. ${review.category} — ${review.categoryName}`;
};

export const ReviewCard = <TReview extends ReviewCardData>({
    review,
    variant = 'default',
    statusSlot,
    className,
}: ReviewCardProps<TReview>) => {
    const comment = review.comment?.trim() ?? '';

    return (
        <div
            className={cn(
                variant === 'compact'
                    ? 'bg-card rounded-lg border p-3'
                    : 'bg-card text-card-foreground rounded-xl border p-4 shadow-sm transition-all',
                className,
            )}
        >
            <div
                className={cn(
                    'space-y-4',
                    variant === 'compact' && 'space-y-3',
                )}
            >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                        <UserAvatar
                            avatarUrl={review.authorAvatarUrl ?? undefined}
                            fullName={review.authorName}
                        />

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2
                                    className={cn(
                                        'font-bold',
                                        variant === 'compact' && 'text-sm',
                                    )}
                                >
                                    {review.authorName}
                                </h2>
                                {statusSlot}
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
                        <Badge
                            variant="secondary"
                            showIcon={false}
                            className="text-xs"
                        >
                            {getCategoryLabel(review)}
                        </Badge>
                    </div>
                </div>

                {comment && (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                        {comment}
                    </p>
                )}
            </div>
        </div>
    );
};
