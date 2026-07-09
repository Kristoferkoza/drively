import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/**
 * Small keyboard-key token used in inline help and command hints.
 *
 * It intentionally stays visual-only and does not register shortcuts by itself;
 * consumers still need to handle keyboard events in their own interaction layer.
 */
export const Kbd = ({ className, ...props }: ComponentProps<'kbd'>) => (
    <kbd
        className={cn(
            'bg-muted text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-md border px-1.5 font-mono text-[0.6875rem] leading-none font-bold shadow-xs',
            className,
        )}
        {...props}
    />
);
