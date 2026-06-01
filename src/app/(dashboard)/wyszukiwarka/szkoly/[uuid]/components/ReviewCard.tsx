import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Star } from 'lucide-react';

import { UserAvatar } from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type { Review } from '../lib/schemas';

const STARS = [0, 1, 2, 3, 4] as const;

export const ReviewCard = ({ review }: { review: Review }) => {
    const comment = review.comment.trim();

    return (
        <div className="bg-card border-border space-y-3 rounded-xl border p-4">
            <div className="flex items-start gap-3">
                <UserAvatar
                    avatarUrl={review.authorAvatarUrl ?? undefined}
                    fullName={review.authorName}
                />

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-foreground font-bold">
                            {review.authorName}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                            Kat. {review.category}
                        </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                        <div
                            className="flex"
                            aria-label={`Ocena: ${review.rating} na 5`}
                            role="img"
                        >
                            {STARS.map((i) => (
                                <Star
                                    key={i}
                                    aria-hidden="true"
                                    className={cn(
                                        'size-4 shrink-0',
                                        i < review.rating
                                            ? 'fill-yellow-500 text-yellow-500'
                                            : 'text-muted',
                                    )}
                                />
                            ))}
                        </div>

                        <span className="text-muted-foreground text-xs">
                            {format(review.date, 'd MMM yyyy', { locale: pl })}
                        </span>
                    </div>
                </div>
            </div>

            {comment && (
                <p className="text-muted-foreground text-sm">{comment}</p>
            )}
        </div>
    );
};
