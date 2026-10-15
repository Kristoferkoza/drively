'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { calculatePercent } from '@/lib/formatters/number';

interface RatingDistributionItem {
    rating: number;
    count: number;
}

interface RatingDistributionChartProps {
    ratingCounts: RatingDistributionItem[];
    activeRating: string;
    title?: string;
    description: string;
    summaryLabel: string;
    onRatingClick: (rating: number) => void;
}

export const RatingDistributionChart = ({
    ratingCounts,
    activeRating,
    title = 'Rozkład ocen',
    description,
    summaryLabel,
    onRatingClick,
}: RatingDistributionChartProps) => {
    const maxCount = Math.max(...ratingCounts.map((item) => item.count), 1);
    // The backend drops a rating it has no bar for, so such a value filters nothing.
    const activeItem = ratingCounts.find(
        (item) => String(item.rating) === activeRating,
    );

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <CardTitle>{title}</CardTitle>
                        <p className="text-muted-foreground text-sm">
                            {description}
                        </p>
                    </div>
                    <p className="text-muted-foreground text-sm">
                        {summaryLabel}
                    </p>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {/* The list it filters starts far below, so the filter is named here,
                    on a line of fixed height that never moves the bar under the pointer. */}
                <div className="flex min-h-10 items-center justify-between gap-3 max-sm:min-h-11">
                    <p
                        aria-live="polite"
                        className={cn(
                            'text-sm',
                            !activeItem && 'text-muted-foreground',
                        )}
                    >
                        {activeItem ? (
                            <>
                                Lista opinii: tylko ocena{' '}
                                <span className="font-bold">
                                    {activeItem.rating} ★
                                </span>
                            </>
                        ) : (
                            'Kliknij słupek, żeby zawęzić listę opinii do jednej oceny.'
                        )}
                    </p>
                    {activeItem && (
                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            className="shrink-0"
                            onClick={() => onRatingClick(activeItem.rating)}
                        >
                            Pokaż wszystkie
                        </Button>
                    )}
                </div>

                {ratingCounts.map(({ rating, count }) => {
                    const isActive = activeRating === String(rating);
                    const percent = calculatePercent(count, maxCount);

                    return (
                        <Button
                            key={rating}
                            type="button"
                            variant="ghost"
                            className={cn(
                                'h-auto w-full justify-start rounded-md text-left max-sm:px-4 max-sm:py-2',
                                isActive && 'bg-yellow-500/15',
                            )}
                            onClick={() => onRatingClick(rating)}
                            aria-pressed={isActive}
                        >
                            {/* A text glyph: inside a Button, lucide icons are reserved
                                for the button's own icon prop. */}
                            <span className="w-10 shrink-0 text-sm font-bold tabular-nums sm:w-20">
                                {rating} ★
                            </span>
                            <span className="bg-muted h-3 min-w-0 flex-1 overflow-hidden rounded-full">
                                <span
                                    className="block h-full rounded-full bg-yellow-500"
                                    style={{ width: `${percent}%` }}
                                />
                            </span>
                            <span className="w-8 shrink-0 text-right text-sm tabular-nums sm:w-16">
                                {count}
                            </span>
                        </Button>
                    );
                })}
            </CardContent>
        </Card>
    );
};
