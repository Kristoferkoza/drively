'use client';

import * as React from 'react';

import { Progress as ProgressPrimitive } from 'radix-ui';

import { cn } from '@/lib/cn';

type ProgressProps = React.ComponentProps<typeof ProgressPrimitive.Root> & {
    /**
     * Accessible name announced by screen readers alongside the value
     * (e.g. "Postęp teorii: 40%"). Required so every progress bar identifies
     * what it measures.
     */
    'aria-label': string;
};

const Progress = ({ className, value, ...props }: ProgressProps) => {
    return (
        <ProgressPrimitive.Root
            data-slot="progress"
            className={cn(
                'bg-primary/20 relative h-2 w-full overflow-hidden rounded-full',
                className,
            )}
            {...props}
        >
            <ProgressPrimitive.Indicator
                data-slot="progress-indicator"
                className="bg-primary h-full w-full flex-1 transition-all"
                style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
            />
        </ProgressPrimitive.Root>
    );
};

export { Progress };
