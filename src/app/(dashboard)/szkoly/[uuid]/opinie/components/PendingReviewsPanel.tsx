'use client';

import { useTransition } from 'react';

import { Clock3 } from 'lucide-react';

import { EntityListEmptyState } from '@/components/entity';
import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import { ReviewStatusBadge } from '@/components/status';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SchoolReview } from '../lib/schemas';

interface PendingReviewsPanelProps {
    reviews: SchoolReview[];
    totalCount: number;
}

export const PendingReviewsPanel = ({
    reviews,
    totalCount,
}: PendingReviewsPanelProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <Card aria-busy={pending}>
            <CardHeader>
                <CardTitle>Opinie do obsługi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm leading-relaxed">
                    To opinie oczekujące na decyzję. Po weryfikacji można je
                    opublikować albo ukryć zgodnie z zasadami szkoły.
                </p>

                {reviews.length > 0 ? (
                    <div className="space-y-3">
                        {reviews.map((review) => (
                            <ReviewCard
                                key={review.uuid}
                                review={review}
                                statusSlot={
                                    <ReviewStatusBadge status={review.status} />
                                }
                            />
                        ))}
                    </div>
                ) : (
                    <EntityListEmptyState
                        icon={Clock3}
                        title="Brak opinii do obsługi"
                        description="Nowe opinie oczekujące na decyzję pojawią się tutaj."
                    />
                )}

                <Pagination
                    totalItems={totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </CardContent>
        </Card>
    );
};
