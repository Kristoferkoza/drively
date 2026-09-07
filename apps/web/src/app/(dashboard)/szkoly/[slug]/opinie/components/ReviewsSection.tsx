'use client';

import { useTransition } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import { ReviewStatusBadge } from '@/components/status';

import { BRAND_NAME } from '@/lib/brand';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';

import type { SchoolReview, SchoolReviewsSummary } from '../lib/schemas';
import { ReviewsFilters } from './ReviewsFilters';
import { ReviewsRatingChart } from './ReviewsRatingChart';

const REPORT_REVIEW_DESCRIPTION = [
    'Opisz, dlaczego ta opinia narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}, nie do tej szkoły.`,
].join(' ');

interface ReviewsSectionProps {
    reviews: SchoolReview[];
    totalCount: number;
    summary: SchoolReviewsSummary;
    hasActiveFilters: boolean;
}

export const ReviewsSection = ({
    reviews,
    totalCount,
    summary,
    hasActiveFilters,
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
                                    <ReviewStatusBadge status={review.status} />
                                }
                                actionSlot={
                                    <ReportContentDialog
                                        action={(prev, formData) =>
                                            reportSchoolReviewAction(
                                                review.uuid,
                                                prev,
                                                formData,
                                            )
                                        }
                                        title="Zgłoś opinię"
                                        description={REPORT_REVIEW_DESCRIPTION}
                                    />
                                }
                            />
                        ))
                    ) : (
                        <EmptyState
                            title={
                                hasActiveFilters
                                    ? 'Brak pasujących opinii'
                                    : 'Brak opinii'
                            }
                            description={
                                hasActiveFilters
                                    ? 'Żadna opinia nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć wszystkie.'
                                    : 'Opinie pojawią się tutaj, gdy pierwszy kursant oceni szkołę po zakończonym kursie.'
                            }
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
