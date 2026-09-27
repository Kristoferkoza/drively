'use client';

import { useTransition } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Pagination } from '@/components/pagination';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import type {
    PublicReviewsSummary,
    Review,
} from '@/components/school-profile/schemas';

import { BRAND_NAME } from '@/lib/brand';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';

import { PUBLIC_REVIEW_FILTERS_RESET } from '../lib/constants';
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
    const [, setFilters] = useQueryStates(
        {
            szukaj: parseAsString,
            ocena: parseAsString,
            kategoria: parseAsString,
            strona: parseAsIndex,
        },
        { shallow: false, startTransition },
    );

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
                                    ? 'Żadna opinia nie pasuje do wybranych filtrów.'
                                    : 'Opinie wystawiają kursanci po zakończeniu kursu w tej szkole. Ta szkoła nie ma jeszcze żadnej opublikowanej.'
                            }
                            action={
                                hasActiveFilters ? (
                                    <EmptyStateAction
                                        onClick={() =>
                                            void setFilters(
                                                PUBLIC_REVIEW_FILTERS_RESET,
                                            )
                                        }
                                    >
                                        Wyczyść filtry
                                    </EmptyStateAction>
                                ) : undefined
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
