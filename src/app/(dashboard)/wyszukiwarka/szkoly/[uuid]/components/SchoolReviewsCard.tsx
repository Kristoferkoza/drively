import { ChevronRight, Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Review } from '@/lib/review/schemas';

import { ReviewCard } from './ReviewCard';
import { formatReviewsCount } from '@/utils/reviewHelper';

interface SchoolReviewsCardProps {
    reviewCount: number;
    reviews: Review[];
    onShowAll?: () => void;
}

const PREVIEW_COUNT = 3;

export const SchoolReviewsCard = ({
    reviewCount,
    reviews,
    onShowAll,
}: SchoolReviewsCardProps) => {
    const preview = reviews.slice(0, PREVIEW_COUNT);
    const canShowAll = reviews.length > PREVIEW_COUNT && Boolean(onShowAll);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Star className="size-4 shrink-0" aria-hidden="true" />
                        Opinie kursantów
                    </CardTitle>
                    <span className="text-muted-foreground text-sm">
                        {formatReviewsCount(reviewCount)}
                    </span>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {preview.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                        Brak opinii do wyświetlenia.
                    </p>
                ) : (
                    preview.map((review) => (
                        <ReviewCard key={review.uuid} review={review} />
                    ))
                )}

                {canShowAll && (
                    <Button
                        variant="ghost"
                        className="w-full"
                        onClick={onShowAll}
                    >
                        Zobacz wszystkie opinie
                        <ChevronRight
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </Button>
                )}
            </CardContent>
        </Card>
    );
};
