'use client';

import type { ComponentProps, TransitionStartFunction } from 'react';

import { parseAsIndex, useQueryStates } from 'nuqs';

import { setNullableFilter } from '@/components/entity/filters';

import { formatRating } from '@/lib/formatters/number';
import { formatCountPl } from '@/utils/pluralize-pl';

import { RatingDistributionChart } from './RatingDistributionChart';
import { reviewFilterParsers } from './searchParams';

export interface ReviewsRatingSummary {
    averageRating: number;
    publicCount: number;
    ratingCounts: ComponentProps<
        typeof RatingDistributionChart
    >['ratingCounts'];
}

interface ReviewsRatingChartProps {
    summary: ReviewsRatingSummary;
    description: string;
    averageLabel: string;
    startTransition: TransitionStartFunction;
}

// A bar is a filter: clicking the active rating again clears it.
export const ReviewsRatingChart = ({
    summary,
    description,
    averageLabel,
    startTransition,
}: ReviewsRatingChartProps) => {
    const [{ ocena }, setFilters] = useQueryStates(
        {
            ocena: reviewFilterParsers.ocena,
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
            description={description}
            summaryLabel={`${averageLabel} ${formatRating(summary.averageRating, { fractionDigits: 2 })} z ${formatCountPl(summary.publicCount, { one: 'opinia', few: 'opinie', many: 'opinii' })}`}
            onRatingClick={handleRatingClick}
        />
    );
};
