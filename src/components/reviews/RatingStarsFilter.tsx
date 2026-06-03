'use client';

import { useId } from 'react';

import { Star } from 'lucide-react';

import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

const RATING_VALUES = [1, 2, 3, 4, 5] as const;

interface RatingStarsFilterProps {
    value: string;
    onValueChange(value: string | null): void;
    label?: string;
    className?: string;
}

export const RatingStarsFilter = ({
    value,
    onValueChange,
    label = 'Ocena',
    className,
}: RatingStarsFilterProps) => {
    const labelId = useId();
    const selectedRating = Number(value) || 0;

    const handleRatingClick = (rating: number) => {
        onValueChange(value === String(rating) ? null : String(rating));
    };

    return (
        <div className={cn('w-full space-y-2 sm:w-40', className)}>
            <Label id={labelId} className="whitespace-nowrap">
                {label}
            </Label>

            <div
                className="border-input flex w-full items-center rounded-md border bg-white px-4 py-3 shadow-xs"
                role="radiogroup"
                aria-labelledby={labelId}
            >
                {RATING_VALUES.map((rating) => {
                    const isSelected = selectedRating === rating;
                    const isFilled = selectedRating >= rating;

                    return (
                        <button
                            key={rating}
                            type="button"
                            className="focus-visible:ring-ring/30 rounded-sm p-0.5 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                            onClick={() => handleRatingClick(rating)}
                            aria-label={
                                isSelected
                                    ? `Wyczyść filtr ocen ${rating}`
                                    : `Pokaż opinie z oceną ${rating}`
                            }
                            aria-checked={isSelected}
                            role="radio"
                        >
                            <Star
                                className={cn(
                                    'size-5 transition-colors',
                                    isFilled
                                        ? 'fill-yellow-500 text-yellow-500'
                                        : 'text-gray-200',
                                )}
                                aria-hidden="true"
                            />
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
