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

// Badge text is sentence case at 12px, as in the approved mockups: the caps
// treatment made every chip shout and the owner rejected it in the phase 7
// audit (note 1). Uppercase stays with the text-label role, which is for
// section labels, not for status chips. Colour is still never the only
// carrier: text always accompanies it and status tones get a default glyph
// from BADGE_VARIANT_ICON.
const badgeVariants = cva(
    'font-heading inline-flex items-center justify-center rounded-md px-2 has-[svg]:pl-1 py-0.5 text-xs w-fit whitespace-nowrap shrink-0 [&>svg]:size-3.5 gap-1 overflow-hidden',
    {
        variants: {
            variant: {
                default: 'bg-muted text-foreground hover:bg-muted/80',
                primary: 'bg-primary !text-white hover:bg-primary/90',
                secondary: 'bg-secondary !text-white hover:bg-secondary/90',
                success: 'bg-green-600 !text-white hover:bg-green-600/90',
                warning: 'bg-yellow-700 !text-gray-950 hover:bg-yellow-700/90',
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

// Status system (L26-DS-07): the same tone gets the same glyph on web and
// mobile: success = check in a circle, warning = warning triangle,
// danger = X in a circle, pending = clock. Mobile mirrors this map in
// apps/mobile/.../ui/Badge.tsx; if you change the glyph here, change it
// there too.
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
