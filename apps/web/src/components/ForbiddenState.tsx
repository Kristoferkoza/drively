import type { ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { Lock } from 'lucide-react';

import { cn } from '@/lib/cn';

// L26-DS-04: missing permission is NOT an empty state (DESIGN.md §6), it is
// a separate pattern. It states plainly that the section exists but the
// user's role does not cover it, and points to a path forward (ask for
// permissions) instead of pretending there is no data. The warning-toned
// tile distinguishes it from the blue empty state.
const forbiddenStateVariants = cva(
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

type ForbiddenStateProps = {
    /** Heading; defaults to naming the missing access plainly. */
    title?: string;
    /** Explanation and next step; default points to the school owner. */
    description?: ReactNode;
    variant?: VariantProps<typeof forbiddenStateVariants>['variant'];
    /** Heading level, as in EmptyState, to keep the page outline correct. */
    titleAs?: 'h2' | 'h3' | 'h4' | 'p';
    /** Optional action, usually EmptyStateAction with a link back. */
    action?: ReactNode;
    className?: string;
};

export const ForbiddenState = ({
    title = 'Brak dostępu do tej sekcji',
    description = 'Twoja rola w tej szkole nie obejmuje tego widoku. Jeśli go potrzebujesz, poproś właściciela lub biuro o nadanie uprawnień.',
    variant = 'default',
    titleAs: TitleTag = 'h2',
    action,
    className,
}: ForbiddenStateProps) => (
    <div
        data-slot="forbidden-state"
        className={cn(forbiddenStateVariants({ variant }), className)}
    >
        <div
            className={cn(
                'text-warning-text flex items-center justify-center bg-yellow-500/12',
                variant === 'inline'
                    ? 'size-10 rounded-lg'
                    : 'size-14 rounded-md',
            )}
            aria-hidden="true"
        >
            <Lock className={variant === 'inline' ? 'size-5' : 'size-7'} />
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

export { forbiddenStateVariants };
