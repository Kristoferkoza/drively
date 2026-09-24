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
                            {/* The star stays a text glyph: this label sits
                                inside a Button, and the repo rule (and its test)
                                reserves lucide icons for the button's own icon
                                prop, which this is not. */}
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
