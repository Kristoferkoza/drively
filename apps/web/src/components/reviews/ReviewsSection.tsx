'use client';

import {
    createContext,
    useContext,
    useTransition,
    type ReactNode,
    type TransitionStartFunction,
} from 'react';

import { SearchX, Star } from 'lucide-react';
import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { ReportContentDialog } from '@/components/moderation/ReportContentDialog';
import { Pagination } from '@/components/pagination';
import { ReviewStatusBadge } from '@/components/status';

import { BRAND_NAME } from '@/lib/brand';
import { reportSchoolReviewAction } from '@/lib/moderation/actions';
import type { ReviewStatus } from '@/lib/status/reviews';

import { ReviewCard, type ReviewCardData } from './ReviewCard';
import {
    ReviewsRatingChart,
    type ReviewsRatingSummary,
} from './ReviewsRatingChart';

const REPORT_REVIEW_DESCRIPTION = [
    'Opisz, dlaczego ta opinia narusza zasady.',
    `Zgłoszenie trafi do zespołu moderacji ${BRAND_NAME}, nie do tej szkoły.`,
].join(' ');

const ReviewsTransitionContext = createContext<TransitionStartFunction | null>(
    null,
);

// The filters arrive as an element from a server page, which cannot hand over a
// function, so they take the section's transition from here.
export const useReviewsTransition = () => {
    const startTransition = useContext(ReviewsTransitionContext);
    if (!startTransition) {
        throw new Error('useReviewsTransition is used outside ReviewsSection');
    }
    return startTransition;
};

type SectionReview = ReviewCardData & { uuid: string; status?: ReviewStatus };

interface ReviewsSectionProps<TReview extends SectionReview> {
    reviews: TReview[];
    totalCount: number;
    summary: ReviewsRatingSummary;
    hasActiveFilters: boolean;
    filters: ReactNode;
    chart: { description: string; averageLabel: string };
    empty: { description: string; filteredDescription: string };
    /** The moderation status, for the school that moderates its reviews. */
    showStatus?: boolean;
    /** Offered on a filtered empty list; sorting only orders, so it stays. */
    filterReset?: Partial<
        Record<'szukaj' | 'ocena' | 'kategoria' | 'strona', null>
    >;
}

export const ReviewsSection = <TReview extends SectionReview>({
    reviews,
    totalCount,
    summary,
    hasActiveFilters,
    filters,
    chart,
    empty,
    showStatus = false,
    filterReset,
}: ReviewsSectionProps<TReview>) => {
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
        <ReviewsTransitionContext value={startTransition}>
            <section className="space-y-6">
                <ReviewsRatingChart
                    summary={summary}
                    description={chart.description}
                    averageLabel={chart.averageLabel}
                    startTransition={startTransition}
                />

                {filters}

                <div
                    className={
                        pending
                            ? 'pointer-events-none opacity-50 select-none'
                            : ''
                    }
                >
                    <div className="space-y-3">
                        {reviews.length > 0 ? (
                            reviews.map((review) => (
                                <ReviewCard
                                    key={review.uuid}
                                    review={review}
                                    statusSlot={
                                        showStatus && review.status ? (
                                            <ReviewStatusBadge
                                                status={review.status}
                                            />
                                        ) : undefined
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
                                            description={
                                                REPORT_REVIEW_DESCRIPTION
                                            }
                                        />
                                    }
                                />
                            ))
                        ) : (
                            <EmptyState
                                icon={hasActiveFilters ? SearchX : Star}
                                title={
                                    hasActiveFilters
                                        ? 'Brak pasujących opinii'
                                        : 'Brak opinii'
                                }
                                description={
                                    hasActiveFilters
                                        ? empty.filteredDescription
                                        : empty.description
                                }
                                action={
                                    hasActiveFilters && filterReset ? (
                                        <EmptyStateAction
                                            onClick={() =>
                                                void setFilters(filterReset)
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
        </ReviewsTransitionContext>
    );
};
