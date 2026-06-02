'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';

import type { SchoolReview, SchoolReviewsSummary } from '../lib/schemas';
import { ReviewVisibilityBadge } from './ReviewVisibilityBadge';
import { ReviewsFilters } from './ReviewsFilters';
import { ReviewsRatingChart } from './ReviewsRatingChart';

interface ReviewsSectionProps {
    reviews: SchoolReview[];
    totalCount: number;
    summary: SchoolReviewsSummary;
}

export const ReviewsSection = ({
    reviews,
    totalCount,
    summary,
}: ReviewsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <section className="space-y-6">
            <ReviewsRatingChart
                summary={summary}
                startTransition={startTransition}
            />

            <ReviewsFilters
                summary={summary}
                startTransition={startTransition}
            />

            <div
                className={
                    pending ? 'pointer-events-none opacity-50 select-none' : ''
                }
            >
                <div className="space-y-3">
                    {reviews.length > 0 ? (
                        reviews.map((review) => (
                            <ReviewCard
                                key={review.uuid}
                                review={review}
                                statusSlot={
                                    <ReviewVisibilityBadge
                                        status={review.status}
                                    />
                                }
                            />
                        ))
                    ) : (
                        <div className="border-border text-muted-foreground rounded-xl border p-6 text-center text-sm">
                            Brak opinii spełniających aktualne filtry.
                        </div>
                    )}
                </div>
            </div>

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />
        </section>
    );
};
