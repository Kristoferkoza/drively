import { UserAvatar } from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate } from '@/utils/date';

import type { SchoolReview } from '../lib/schemas';
import { ReviewStars } from './ReviewStars';
import { ReviewVisibilityBadge } from './ReviewVisibilityBadge';

interface ReviewCardProps {
    review: SchoolReview;
}

export const ReviewCard = ({ review }: ReviewCardProps) => (
    <Card>
        <CardContent className="space-y-4 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                    <UserAvatar
                        avatarUrl={review.authorAvatarUrl ?? undefined}
                        fullName={review.authorName}
                    />

                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-bold">{review.authorName}</h2>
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
                    <Badge variant="secondary" showIcon={false}>
                        Kat. {review.category}
                    </Badge>
                </div>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">
                {review.comment || 'Autor opinii nie dodał komentarza.'}
            </p>
        </CardContent>
    </Card>
);
