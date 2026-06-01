'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { PublicReviewsSummary } from '../../lib/schemas';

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
            page: parseAsIndex.withDefault(0),
        },
        {
            shallow: false,
            startTransition,
        },
    );

    const maxCount = Math.max(
        ...summary.ratingCounts.map((item) => item.count),
        1,
    );

    const handleRatingClick = (rating: number) => {
        const nextRating = ocena === String(rating) ? null : String(rating);
        void setFilters({ ocena: nextRating, page: 0 });
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <CardTitle>Rozkład ocen</CardTitle>
                        <p className="text-muted-foreground text-sm">
                            Kliknij ocenę, aby przefiltrować opinie.
                        </p>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Średnia {summary.averageRating.toFixed(2)} z{' '}
                        {summary.publicCount} opinii
                    </p>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {summary.ratingCounts.map(({ rating, count }) => {
                    const isActive = ocena === String(rating);
                    const percent = Math.round((count / maxCount) * 100);

                    return (
                        <Button
                            key={rating}
                            type="button"
                            variant="ghost"
                            className={cn(
                                'h-auto w-full justify-start rounded-md text-left max-sm:px-4 max-sm:py-2',
                                isActive && 'bg-yellow-100',
                            )}
                            onClick={() => handleRatingClick(rating)}
                            aria-pressed={isActive}
                        >
                            <span className="w-10 sm:w-20 shrink-0 text-sm font-bold">
                                {rating} ★
                            </span>
                            <span className="bg-gray-100 h-3 min-w-0 flex-1 overflow-hidden rounded-full">
                                <span
                                    className="bg-yellow-500 block h-full rounded-full"
                                    style={{ width: `${percent}%` }}
                                />
                            </span>
                            <span className="w-8 sm:w-16 shrink-0 text-right text-sm">
                                {count}
                            </span>
                        </Button>
                    );
                })}
            </CardContent>
        </Card>
    );
};
