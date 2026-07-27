import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import { SearchX, type LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

// The empty state speaks "Tablica" (L26-DS-04): the surface follows section
// grammar (4px radius, no shadow), and the icon tile is SignTile, a brand
// motif instead of a stock gray square. The empty state explains and leads
// to an action.
const emptyStateVariants = cva(
    'flex w-full flex-col items-center justify-center text-center',
    {
        variants: {
            variant: {
                default:
                    'bg-background gap-4 overflow-hidden rounded-sm border px-6 py-10',
                compact:
                    'bg-background gap-3 overflow-hidden rounded-sm border px-4 py-6',
                card: 'bg-card gap-4 overflow-hidden rounded-sm border p-6',
                inline: 'gap-3 px-2 py-4',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const emptyStateTileSize = {
    default: 'lg',
    compact: 'md',
    card: 'lg',
    inline: 'sm',
} as const;

const emptyStateTitleVariants = cva('font-heading font-bold', {
    variants: {
        variant: {
            default: 'text-2xl',
            compact: 'text-lg',
            card: 'text-xl',
            inline: 'text-base',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

type EmptyStateVariantProps = VariantProps<typeof emptyStateVariants>;

type EmptyStateProps = {
    /** Main heading displayed in the empty state. */
    title: string;
    /** Optional supporting content displayed below the title. */
    description?: ReactNode;
    /** Optional Lucide icon rendered above the title. */
    icon?: LucideIcon;
    /** Optional visual variant used to fit the empty state into different contexts. */
    variant?: EmptyStateVariantProps['variant'];
    /**
     * Heading element used for the title. Defaults to `h2`. Use a lower level
     * (e.g. `h3`) when the empty state is nested under a section that already
     * has its own heading, to keep the document outline correct.
     */
    titleAs?: 'h2' | 'h3' | 'h4' | 'p';
    /** Optional action slot, usually rendered with EmptyStateAction. */
    action?: ReactNode;
    /** Optional additional class names for the root container. */
    className?: string;
};

type EmptyStateActionProps = Omit<
    ComponentProps<typeof Button>,
    'asChild' | 'children'
> & {
    children: ReactNode;
    href?: string;
    icon?: LucideIcon;
};

export const EmptyStateAction = ({
    children,
    href,
    icon: Icon,
    ...buttonProps
}: EmptyStateActionProps) => {
    if (href) {
        return (
            <Button asChild {...buttonProps}>
                <Link href={href}>
                    <span>{children}</span>
                    {Icon && (
                        <Icon className="size-5 shrink-0" aria-hidden="true" />
                    )}
                </Link>
            </Button>
        );
    }

    return (
        <Button type="button" {...buttonProps}>
            <span>{children}</span>
            {Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}
        </Button>
    );
};

/**
 * Displays a reusable empty state with an icon, title, description,
 * and an optional action slot.
 */
export const EmptyState = ({
    title,
    description,
    icon = SearchX,
    variant = 'default',
    titleAs: TitleTag = 'h2',
    action,
    className,
}: EmptyStateProps) => (
    <div className={cn(emptyStateVariants({ variant }), className)}>
        <SignTile
            icon={icon}
            variant="soft"
            size={emptyStateTileSize[variant ?? 'default']}
        />

        <div className="space-y-2">
            <TitleTag className={emptyStateTitleVariants({ variant })}>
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

export { emptyStateVariants };
