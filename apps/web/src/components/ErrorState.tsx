import type { ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { AlertTriangle } from 'lucide-react';

import { cn } from '@/lib/cn';

// A failed read is not an empty result: the data exists and we could not get
// it, so this says so and offers the way back instead of an empty list.
const errorStateVariants = cva(
    'flex w-full flex-col items-center justify-center text-center',
    {
        variants: {
            variant: {
                default:
                    'bg-background gap-4 overflow-hidden rounded-lg border px-6 py-10',
                card: 'bg-card gap-4 overflow-hidden rounded-lg border p-6',
                inline: 'gap-3 px-2 py-4',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

type ErrorStateProps = {
    /** Heading; defaults to naming the failed read plainly. */
    title?: string;
    /** Explanation and next step; default points at trying again. */
    description?: ReactNode;
    variant?: VariantProps<typeof errorStateVariants>['variant'];
    /** Heading level, as in EmptyState, to keep the page outline correct. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'p';
    /** Optional action, usually EmptyStateAction with a retry. */
    action?: ReactNode;
    className?: string;
};

export const ErrorState = ({
    title = 'Nie udało się wczytać danych',
    description = 'Spróbuj ponownie za chwilę. Jeśli to się powtórzy, daj nam znać.',
    variant = 'default',
    titleAs: TitleTag = 'h2',
    action,
    className,
}: ErrorStateProps) => (
    <div
        data-slot="error-state"
        // Announced when it appears, the way a failure has to be, and the same
        // role `ErrorBox` carries for a failure inside a form.
        role="alert"
        className={cn(errorStateVariants({ variant }), className)}
    >
        <div
            className={cn(
                'text-danger-text flex items-center justify-center bg-red-600/10',
                variant === 'inline'
                    ? 'size-10 rounded-lg'
                    : 'size-14 rounded-md',
            )}
            aria-hidden="true"
        >
            <AlertTriangle
                className={variant === 'inline' ? 'size-5' : 'size-7'}
            />
        </div>

        <div className="space-y-2">
            <TitleTag
                className={cn(
                    'font-heading font-bold',
                    variant === 'inline' ? 'text-base' : 'text-xl',
                )}
            >
                {title}
            </TitleTag>

            {description && (
                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    {description}
                </p>
            )}
        </div>

        {action && <div>{action}</div>}
    </div>
);
