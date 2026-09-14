'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { setNullableFilter } from '@/components/entity/filters';
import { RatingDistributionChart } from '@/components/reviews/RatingDistributionChart';
import type { PublicReviewsSummary } from '@/components/school-profile/schemas';

import { formatRating } from '@/lib/formatters/number';
import { formatCountPl } from '@/utils/pluralize-pl';

interface PublicReviewsRatingChartProps {
    summary: PublicReviewsSummary;
    startTransition: TransitionStartFunction;
}

export const PublicReviewsRatingChart = ({
    summary,
    startTransition,
}: PublicReviewsRatingChartProps) => {
    const [{ ocena }, setFilters] = useQueryStates(
        {
            ocena: parseAsString.withDefault(''),
            strona: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            startTransition,
        },
    );

    const handleRatingClick = (rating: number) => {
        const nextRating = ocena === String(rating) ? null : String(rating);
        setNullableFilter(setFilters, 'ocena', nextRating);
    };

    return (
        <RatingDistributionChart
            ratingCounts={summary.ratingCounts}
            activeRating={ocena}
            description="Kliknij ocenę, aby przefiltrować publiczne opinie."
            summaryLabel={`Średnia ${formatRating(summary.averageRating, { fractionDigits: 2 })} z ${formatCountPl(summary.publicCount, { one: 'opinia', few: 'opinie', many: 'opinii' })}`}
            onRatingClick={handleRatingClick}
        />
    );
};
