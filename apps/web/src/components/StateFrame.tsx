import type { ComponentProps, ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

// The frame the four section states share: surface, icon tile, heading, description and action.
// A state brings only its icon, tint, ARIA attributes and default copy.
const stateFrameVariants = cva(
    'flex w-full flex-col items-center justify-center text-center',
    {
        variants: {
            variant: {
                default:
                    'bg-background gap-4 overflow-hidden rounded-lg border px-6 py-10',
                compact:
                    'bg-background gap-3 overflow-hidden rounded-lg border px-4 py-6',
                card: 'bg-card gap-4 overflow-hidden rounded-lg border p-6',
                inline: 'gap-3 px-2 py-4',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const tileSize = {
    default: 'lg',
    compact: 'md',
    card: 'lg',
    inline: 'sm',
} as const;

const titleVariants = cva('font-heading font-bold', {
    variants: {
        variant: {
            default: 'text-xl',
            compact: 'text-lg',
            card: 'text-xl',
            inline: 'text-base',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

type StateVariant = NonNullable<
    VariantProps<typeof stateFrameVariants>['variant']
>;

export type StateFrameProps = {
    title: string;
    description?: ReactNode;
    variant?: StateVariant;
    // Drop to `h3` when the state sits under a section that already has a
    // heading, so the outline stays correct.
    titleAs?: 'h1' | 'h2' | 'h3' | 'h4' | 'p';
    action?: ReactNode;
    className?: string;
};

type StateFrameOwnProps = StateFrameProps & {
    icon: LucideIcon;
    // The tile's tint; without one it keeps the sign's own blue.
    tone?: string;
    iconClassName?: string;
};

export const StateFrame = ({
    title,
    description,
    variant = 'default',
    titleAs: TitleTag = 'h2',
    action,
    className,
    icon,
    tone,
    iconClassName,
    ...rootProps
}: StateFrameOwnProps &
    Omit<ComponentProps<'div'>, keyof StateFrameOwnProps | 'children'>) => (
    <div
        {...rootProps}
        className={cn(stateFrameVariants({ variant }), className)}
    >
        <SignTile
            icon={icon}
            variant="soft"
            size={safeGet(tileSize, variant)}
            className={tone}
            iconClassName={iconClassName}
        />

        <div className="space-y-2">
            <TitleTag className={titleVariants({ variant })}>{title}</TitleTag>

            {description && (
                // `mx-auto` because `max-w-prose` makes this box narrower than
                // the title, and a narrower box without it hugs the left edge
                // of the column while its text centres inside that offset box.
                <p className="text-muted-foreground mx-auto max-w-prose text-sm text-balance">
                    {description}
                </p>
            )}
        </div>

        {action && (
            <div className="flex flex-wrap items-center justify-center gap-2">
                {action}
            </div>
        )}
    </div>
);
