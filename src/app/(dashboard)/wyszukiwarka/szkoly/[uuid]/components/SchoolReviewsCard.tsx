import { ChevronRight, Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Review } from '@/lib/review/schemas';

import { ReviewCard } from './ReviewCard'; // zakładam, że już masz

export const SchoolReviewsCard = ({
    reviewCount,
    reviews,
    onShowAll,
}: {
    reviewCount: number;
    reviews: Review[];
    onShowAll?: () => void;
}) => {
    const preview = reviews.slice(0, 3);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Star className="size-4 shrink-0" aria-hidden="true" />
                        Opinie kursantów
                    </CardTitle>
                    <span className="text-muted-foreground text-sm">
                        {reviewCount} opinii
                    </span>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {preview.map((review) => (
                    <ReviewCard key={review.uuid} review={review} />
                ))}

                {reviews.length > 3 && (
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
