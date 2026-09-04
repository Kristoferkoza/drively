'use client';

import {
    useId,
    useState,
    type ComponentPropsWithRef,
    type MouseEventHandler,
} from 'react';

import { Star } from 'lucide-react';

import { Radio, RadioGroup } from '@/components/ui/radio';

import { cn } from '@/lib/cn';

const STAR_RATING_VALUES = [1, 2, 3, 4, 5] as const;

export type StarRatingValue = (typeof STAR_RATING_VALUES)[number];

type RadioGroupProps = ComponentPropsWithRef<typeof RadioGroup>;

interface StarRatingInputProps extends Omit<
    RadioGroupProps,
    'children' | 'disabled' | 'onBlur' | 'onChange' | 'onValueChange' | 'value'
> {
    value: number | null;
    name?: string;
    disabled?: boolean;
    submitOnSelect?: boolean;
    onBlur?: RadioGroupProps['onBlur'];
    onValueChange?(value: StarRatingValue): void;
    getRatingLabel?(rating: StarRatingValue, selected: boolean): string;
    size?: 'sm' | 'md';
    radioClassName?: string;
    starClassName?: string;
}

const getDefaultRatingLabel = (rating: StarRatingValue, selected: boolean) => {
    if (selected) return `Wybrano ocenę ${rating} z 5`;

    return `Wybierz ocenę ${rating} z 5`;
};

const parseStarRatingValue = (value: string) => {
    const rating = Number(value);

    if (STAR_RATING_VALUES.includes(rating as StarRatingValue)) {
        return rating as StarRatingValue;
    }

    return null;
};

export const StarRatingInput = ({
    value,
    name,
    disabled = false,
    submitOnSelect = false,
    onBlur,
    onValueChange,
    getRatingLabel = getDefaultRatingLabel,
    size = 'md',
    className,
    radioClassName,
    starClassName,
    onMouseLeave,
    ref,
    ...props
}: StarRatingInputProps) => {
    const ratingGroupId = useId();
    const [hoveredRating, setHoveredRating] = useState<number | null>(null);
    const displayRating = hoveredRating ?? value ?? 0;

    const handleValueChange = (nextValue: string) => {
        const rating = parseStarRatingValue(nextValue);

        if (!rating) return;

        onValueChange?.(rating);
    };

    const handleRatingClick: MouseEventHandler<HTMLButtonElement> = (event) => {
        if (!submitOnSelect || disabled) return;

        const form = event.currentTarget.form;

        window.setTimeout(() => {
            form?.requestSubmit();
        }, 0);
    };

    return (
        <RadioGroup
            {...props}
            ref={ref}
            name={name}
            // A defined string every render, even unselected ('' matches no
            // Radio's own value): passing undefined here on some renders and
            // a string on others flips RadioGroup between uncontrolled and
            // controlled, which React warns about and Radix does not undo.
            value={value === null ? '' : String(value)}
            disabled={disabled}
            className={cn('flex items-center gap-1', className)}
            onBlur={onBlur}
            onValueChange={handleValueChange}
            onMouseLeave={(event) => {
                setHoveredRating(null);
                onMouseLeave?.(event);
            }}
        >
            {STAR_RATING_VALUES.map((rating) => {
                const isSelected = value === rating;
                const isFilled = displayRating >= rating;

                return (
                    <Radio
                        key={rating}
                        id={`${ratingGroupId}-${rating}`}
                        value={String(rating)}
                        type="button"
                        hideIndicator
                        aria-label={getRatingLabel(rating, isSelected)}
                        className={cn(
                            // The star itself stays 20 or 24 px; the button
                            // around it grows to 44 on a phone. Five of them
                            // plus the row gap come to 236 px, which fits a
                            // 390 px screen, and they sit side by side rather
                            // than overlapping, so unlike a dense checklist
                            // this one can afford the square.
                            'focus-visible:focus-ring size-auto rounded-md border-0 bg-transparent p-1 shadow-none transition-colors data-[state=checked]:bg-transparent max-sm:size-11',
                            disabled
                                ? 'cursor-not-allowed opacity-60'
                                : 'cursor-pointer',
                            radioClassName,
                        )}
                        onClick={handleRatingClick}
                        onMouseEnter={() => {
                            if (disabled) return;
                            setHoveredRating(rating);
                        }}
                    >
                        <Star
                            className={cn(
                                size === 'sm' ? 'size-5' : 'size-6',
                                'shrink-0 transition-colors',
                                isFilled
                                    ? 'fill-yellow-500 text-yellow-500'
                                    : 'text-muted',
                                starClassName,
                            )}
                            aria-hidden="true"
                        />
                    </Radio>
                );
            })}
        </RadioGroup>
    );
};
