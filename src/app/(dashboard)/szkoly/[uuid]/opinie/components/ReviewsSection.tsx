'use client';

import { useTransition } from 'react';

import { Pagination } from '@/components/pagination';

import type { SchoolReview, SchoolReviewsSummary } from '../lib/schemas';
import { ReviewCard } from './ReviewCard';
import { ReviewsFilters } from './ReviewsFilters';

interface ReviewsSectionProps {
    schoolUuid: string;
    reviews: SchoolReview[];
    totalCount: number;
    summary: SchoolReviewsSummary;
    canManageReviews: boolean;
}

export const ReviewsSection = ({
    schoolUuid,
    reviews,
    totalCount,
    summary,
    canManageReviews,
}: ReviewsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <section className="space-y-4">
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
                                schoolUuid={schoolUuid}
                                canManageReviews={canManageReviews}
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
