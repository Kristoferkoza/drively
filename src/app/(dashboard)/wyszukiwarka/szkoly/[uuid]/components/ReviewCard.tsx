import { format } from 'date-fns';
import { pl } from 'date-fns/locale';
import { Star } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import type { Review } from '@/lib/review/schemas';

interface ReviewCardProps {
    review: Review;
}

export const ReviewCard = ({ review }: ReviewCardProps) => {
    return (
        <div className="bg-card border-border space-y-3 rounded-xl border p-4">
            <div className="flex items-start gap-3">
                <Avatar className="size-10 shrink-0">
                    <AvatarImage
                        src={review.authorAvatarUrl}
                        alt={review.authorName}
                    />
                    <AvatarFallback>
                        {review.authorName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')}
                    </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-foreground font-medium">
                            {review.authorName}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                            Kat. {review.category}
                        </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                        <div className="flex">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                    key={i}
                                    className={cn(
                                        'h-3.5 w-3.5',
                                        i < review.rating
                                            ? 'fill-warning text-warning'
                                            : 'text-muted',
                                    )}
                                />
                            ))}
                        </div>
                        <span className="text-muted-foreground text-xs">
                            {format(new Date(review.date), 'd MMM yyyy', {
                                locale: pl,
                            })}
                        </span>
                    </div>
                </div>
            </div>
            <p className="text-muted-foreground text-sm">{review.comment}</p>
        </div>
    );
};
