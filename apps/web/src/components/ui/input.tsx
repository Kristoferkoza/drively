import * as React from 'react';

import { cn } from '@/lib/cn';

/**
 * The surface an input draws: border, fill and radius. Exported because a
 * control that has to read as an input (the star-rating filter) would otherwise
 * re-type the recipe and drift when it changes.
 */
export const inputSurfaceClassName =
    'border-input dark:bg-input/30 rounded-md border bg-white';

const Input = ({
    className,
    type,
    ...props
}: React.ComponentProps<'input'>) => {
    return (
        <input
            type={type}
            data-slot="input"
            className={cn(
                inputSurfaceClassName,
                'placeholder:text-muted-foreground w-full min-w-0',
                'h-12 px-4 py-0 text-base leading-6 transition-[color,box-shadow] outline-none',
                'file:text-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-bold',
                'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                'focus-visible:border-ring focus-visible:focus-ring',
                'aria-invalid:ring-destructive/20 aria-invalid:border-destructive',
                className,
            )}
            {...props}
        />
    );
};

export { Input };
