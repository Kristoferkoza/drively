import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const bgVariants = cva(
    'shrink-0 inline-flex items-center justify-center rounded-md transition-colors',
    {
        variants: {
            color: {
                white: 'bg-white/20',
                gray: 'bg-gray-900/10',
                blue: 'bg-blue-600/10',
                purple: 'bg-purple-700/10',
                green: 'bg-green-600/10',
                yellow: 'bg-yellow-500/15',
                red: 'bg-red-600/10',
            },
            size: {
                sm: 'p-1.5',
                default: 'p-2',
                lg: 'p-2.5',
                xl: 'p-3',
            },
        },
        defaultVariants: {
            color: 'blue',
            size: 'default',
        },
    },
);

const bgIconVariants = cva('shrink-0', {
    variants: {
        color: {
            white: 'text-white',
            gray: 'text-gray-900',
            blue: 'text-blue-600',
            purple: 'text-purple-700',
            green: 'text-green-600',
            yellow: 'text-yellow-500',
            red: 'text-red-600',
        },
        size: {
            sm: 'size-4',
            default: 'size-5',
            lg: 'size-5',
            xl: 'size-6',
        },
    },
    defaultVariants: {
        color: 'blue',
        size: 'default',
    },
});

type BgIconVariantProps = VariantProps<typeof bgVariants>;

export type BgIconColor = NonNullable<BgIconVariantProps['color']>;
export type BgIconSize = NonNullable<BgIconVariantProps['size']>;

interface BgIconProps extends BgIconVariantProps {
    icon: LucideIcon;
    className?: string;
    iconClassName?: string;
}

/**
 * Renders a Lucide icon inside a shared colored background container.
 */
export const BgIcon = ({
    color = 'blue',
    size = 'default',
    icon: Icon,
    className,
    iconClassName,
}: BgIconProps) => (
    <div className={cn(bgVariants({ color, size }), className)}>
        <Icon
            className={cn(
                'shrink-0',
                bgIconVariants({ color, size }),
                iconClassName,
            )}
            aria-hidden="true"
        />
    </div>
);
