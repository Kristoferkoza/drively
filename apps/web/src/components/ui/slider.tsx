'use client';

import * as React from 'react';

import { Slider as SliderPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

// A slider without a name reads as a bare "slider", so every use has to give one.
type SliderProps = React.ComponentProps<typeof SliderPrimitive.Root> &
    ({ 'aria-label': string } | { 'aria-labelledby': string });

const Slider = ({
    className,
    defaultValue,
    value,
    min = 0,
    max = 100,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
}: SliderProps) => {
    const _values = React.useMemo(
        () =>
            Array.isArray(value)
                ? value
                : Array.isArray(defaultValue)
                  ? defaultValue
                  : [min, max],
        [value, defaultValue, min, max],
    );

    return (
        <SliderPrimitive.Root
            data-slot="slider"
            defaultValue={defaultValue}
            value={value}
            min={min}
            max={max}
            className={cn(
                'relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
                className,
            )}
            {...props}
        >
            <SliderPrimitive.Track
                data-slot="slider-track"
                className={cn(
                    'bg-muted relative grow overflow-hidden rounded-full data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5',
                )}
            >
                <SliderPrimitive.Range
                    data-slot="slider-range"
                    className={cn(
                        'bg-primary absolute data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full',
                    )}
                />
            </SliderPrimitive.Track>
            {Array.from({ length: _values.length }, (_, index) => (
                // Radix gives the thumb the slider role, not the root, so the name goes here.
                <SliderPrimitive.Thumb
                    data-slot="slider-thumb"
                    key={index}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledBy}
                    className="border-primary focus-visible:focus-ring hover:ring-ring/30 block size-4 shrink-0 rounded-full border bg-white transition-[color,box-shadow] hover:ring-4 disabled:pointer-events-none disabled:opacity-50"
                />
            ))}
        </SliderPrimitive.Root>
    );
};

export { Slider };
