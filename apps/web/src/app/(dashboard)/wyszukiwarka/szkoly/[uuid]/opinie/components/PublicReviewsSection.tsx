'use client';

import { useTransition } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import type {
    PublicReviewsSummary,
    Review,
} from '@/components/school-profile/schemas';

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
                        <EmptyState
                            title="Brak opinii"
                            description="Nie znaleziono opinii spełniających aktualne filtry."
                            variant="compact"
                        />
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
