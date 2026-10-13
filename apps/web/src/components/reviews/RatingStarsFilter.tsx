'use client';

import { useId } from 'react';

import { inputSurfaceClassName } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import { StarRatingInput, type StarRatingValue } from './StarRatingInput';

interface RatingStarsFilterProps {
    value: string;
    onValueChange: (value: string | null) => void;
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
    const selectedRating = Number(value) || null;

    const setRating = (rating: StarRatingValue) => {
        onValueChange(value === String(rating) ? null : String(rating));
    };

    return (
        <div className={cn('w-full space-y-2 sm:w-fit', className)}>
            <Label id={labelId} className="whitespace-nowrap">
                {label}
            </Label>

            <StarRatingInput
                value={selectedRating}
                onValueChange={setRating}
                className={cn(inputSurfaceClassName, 'w-full px-3 py-2')}
                aria-labelledby={labelId}
                size="sm"
                getRatingLabel={(rating, selected) =>
                    selected
                        ? `Wyczyść filtr ocen ${rating}`
                        : `Pokaż opinie z oceną ${rating}`
                }
            />
        </div>
    );
};
