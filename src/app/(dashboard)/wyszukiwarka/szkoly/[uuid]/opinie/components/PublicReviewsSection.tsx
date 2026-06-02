'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';

import type { PublicReviewsSummary, Review } from '../../lib/schemas';
import { PublicReviewsFilters } from './PublicReviewsFilters';
import { PublicReviewsRatingChart } from './PublicReviewsRatingChart';

interface PublicReviewsSectionProps {
    reviews: Review[];
    totalCount: number;
    summary: PublicReviewsSummary;
}

export const PublicReviewsSection = ({
    reviews,
    totalCount,
    summary,
}: PublicReviewsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <section className="space-y-6">
            <PublicReviewsRatingChart
                summary={summary}
                startTransition={startTransition}
            />

            <PublicReviewsFilters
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
                            <ReviewCard key={review.uuid} review={review} />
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
