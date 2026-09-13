import type { ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';

import { cn } from '@/lib/cn';

// The fourth state, in the same grammar as the other three, for a wait long
// enough that an empty frame would read as "nothing here".
const loadingStateVariants = cva(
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

type LoadingStateProps = {
    /** Heading; says what is being waited for. */
    title?: string;
    /** Optional line under the title. */
    description?: ReactNode;
    variant?: VariantProps<typeof loadingStateVariants>['variant'];
    /** Heading level, as in EmptyState, to keep the page outline correct. */
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'p';
    className?: string;
};

export const LoadingState = ({
    title = 'Wczytuję dane',
    description,
    variant = 'default',
    titleAs: TitleTag = 'h2',
    className,
}: LoadingStateProps) => (
    <div
        data-slot="loading-state"
        aria-busy="true"
        aria-live="polite"
        className={cn(loadingStateVariants({ variant }), className)}
    >
        <div
            className={cn(
                'text-info-text flex items-center justify-center bg-blue-600/10',
                variant === 'inline'
                    ? 'size-10 rounded-lg'
                    : 'size-14 rounded-md',
            )}
            aria-hidden="true"
        >
            <Loader2
                className={cn(
                    'animate-spin motion-reduce:animate-none',
                    variant === 'inline' ? 'size-5' : 'size-7',
                )}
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
    </div>
);
