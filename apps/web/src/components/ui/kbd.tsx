import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/** Visual only: consumers still register the shortcut in their own interaction layer. */
export const Kbd = ({ className, ...props }: ComponentProps<'kbd'>) => (
    <kbd
        className={cn(
            'bg-muted text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-md border px-1.5 font-mono text-[0.6875rem] leading-none font-bold',
            className,
        )}
        {...props}
    />
);
