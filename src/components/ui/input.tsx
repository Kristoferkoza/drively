import * as React from 'react';

import { cn } from '@/lib/cn';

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
                'placeholder:text-muted-foreground border-input w-full min-w-0',
                'dark:bg-input/30 h-12 rounded-md border bg-white px-4 py-0 text-base leading-6 shadow-xs transition-[color,box-shadow] outline-none',
                'file:text-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-bold',
                'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
                'aria-invalid:ring-destructive/20 aria-invalid:border-destructive',
                className,
            )}
            {...props}
        />
    );
};

export { Input };
