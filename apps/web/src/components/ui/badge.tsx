import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import {
    CheckCircle2,
    CircleXIcon,
    ClockIcon,
    TriangleAlertIcon,
} from 'lucide-react';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/cn';

// Sentence case at 12px: uppercase stays with the text-label role, which is for
// section labels, not status chips. Colour is never the only carrier, status
// tones get a default glyph from BADGE_VARIANT_ICON.
//
// A status tone is a tint plus its own text colour, never a filled block: the
// filled ones are the brand tones above it. `warning` used to be filled amber
// with forced near-black text, the only variant in here carrying dark text, and
// it shouted over every status it stood next to.
const badgeVariants = cva(
    'font-heading inline-flex items-center justify-center rounded-md px-2 has-[svg]:pl-1 py-0.5 text-xs w-fit whitespace-nowrap shrink-0 [&>svg]:size-3.5 gap-1 overflow-hidden',
    {
        variants: {
            variant: {
                default: 'bg-muted text-foreground hover:bg-muted/80',
                primary: 'bg-primary !text-white hover:bg-primary/90',
                secondary: 'bg-secondary !text-white hover:bg-secondary/90',
                success: 'bg-green-600 !text-white hover:bg-green-600/90',
                warning:
                    'bg-yellow-500/12 text-warning-text hover:bg-yellow-500/20',
                destructive:
                    'bg-red-600/10 text-danger-text hover:bg-red-600/15',
                pending: 'bg-blue-600/10 text-info-text hover:bg-blue-600/15',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

type BadgeVariant = Exclude<
    VariantProps<typeof badgeVariants>['variant'],
    undefined | null
>;

type BadgeIconComponent = React.ComponentType<{
    className?: string;
    'aria-hidden'?: boolean;
}>;

// The same tone gets the same glyph on web and mobile. Mobile mirrors this map
// in apps/mobile/.../ui/Badge.tsx; changing a glyph here means changing it there.
export const BADGE_VARIANT_ICON: Partial<
    Record<BadgeVariant, BadgeIconComponent>
> = {
    success: CheckCircle2,
    warning: TriangleAlertIcon,
    destructive: CircleXIcon,
    pending: ClockIcon,
};

const BadgeVariantIcon = ({
    variant,
    className,
}: {
    variant: BadgeVariant;
    className?: string;
}) => {
    // eslint-disable-next-line security/detect-object-injection -- variant is the closed BadgeVariant union, not user input
    const Icon = BADGE_VARIANT_ICON[variant];
    if (!Icon) return null;
    return <Icon className={className} aria-hidden />;
};

const BadgeIcon = ({
    icon,
    variant,
}: {
    icon?: BadgeIconComponent;
    variant: BadgeVariant;
}) => {
    const className = 'size-4 shrink-0 text-current';

    if (icon) {
        return React.createElement(icon, {
            className,
            'aria-hidden': true,
        });
    }

    return <BadgeVariantIcon variant={variant} className={className} />;
};

type BadgeProps = React.ComponentProps<'span'> &
    VariantProps<typeof badgeVariants> & {
        icon?: BadgeIconComponent;
        asChild?: boolean;
        showIcon?: boolean;
    };

const Badge = ({
    className,
    variant = 'default',
    icon,
    showIcon = true,
    asChild = false,
    children,
    ...props
}: BadgeProps) => {
    const Comp = asChild ? Slot.Root : 'span';
    const resolvedVariant = variant ?? 'default';

    return (
        <Comp
            data-slot="badge"
            className={cn(
                badgeVariants({ variant: resolvedVariant }),
                className,
            )}
            {...props}
        >
            {showIcon && <BadgeIcon icon={icon} variant={resolvedVariant} />}
            {children}
        </Comp>
    );
};

export { Badge, badgeVariants, type BadgeVariant };
