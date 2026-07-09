import * as React from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { CheckCircle2, CircleXIcon, ClockIcon, InfoIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const badgeVariants = cva(
    'flex items-center justify-center rounded-md px-2 has-[svg]:pl-1 py-0.5 text-xs w-fit whitespace-nowrap shrink-0 [&>svg]:size-4 gap-1 overflow-hidden',
    {
        variants: {
            variant: {
                default: 'bg-muted text-foreground hover:bg-muted/80',
                primary: 'bg-primary !text-white font-bold hover:bg-primary/90',
                secondary:
                    'bg-secondary !text-white font-bold hover:bg-secondary/90',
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

const BadgeVariantIcon = ({
    variant,
    className,
}: {
    variant: BadgeVariant;
    className?: string;
}) => {
    switch (variant) {
        case 'success':
            return <CheckCircle2 className={className} aria-hidden="true" />;
        case 'warning':
            return <InfoIcon className={className} aria-hidden="true" />;
        case 'destructive':
            return <CircleXIcon className={className} aria-hidden="true" />;
        case 'pending':
            return <ClockIcon className={className} aria-hidden="true" />;
        case 'default':
        case 'primary':
        case 'secondary':
            return null;
    }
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
    const Comp = asChild ? Slot : 'span';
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

export { Badge, type BadgeVariant };
