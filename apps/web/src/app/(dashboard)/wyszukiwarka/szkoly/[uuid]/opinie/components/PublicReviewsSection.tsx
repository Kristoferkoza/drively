'use client';

import { useTransition } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import type {
    PublicReviewsSummary,
    Review,
} from '@/components/school-profile/schemas';

import { BRAND_NAME } from '@/lib/brand';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';

import { PublicReviewsFilters } from './PublicReviewsFilters';
import { PublicReviewsRatingChart } from './PublicReviewsRatingChart';

const REPORT_REVIEW_DESCRIPTION = [
    'Opisz, dlaczego ta opinia narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}, nie do tej szkoły.`,
].join(' ');

interface PublicReviewsSectionProps {
    reviews: Review[];
    totalCount: number;
    summary: PublicReviewsSummary;
    hasActiveFilters: boolean;
}

export const PublicReviewsSection = ({
    reviews,
    totalCount,
    summary,
    hasActiveFilters,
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
                            <ReviewCard
                                key={review.uuid}
                                review={review}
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
                                    : 'Ta szkoła nie ma jeszcze opublikowanych opinii.'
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
