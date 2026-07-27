import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const signTile = cva('flex shrink-0 items-center justify-center', {
    variants: {
        variant: {
            // The L-plate is a flat blue sign, not a lamp: no glow, no drop
            // shadow. Depth comes from the fill against the page.
            solid: 'bg-blue-600 text-white',
            soft: 'bg-blue-600/10 text-info-text',
            onInk: 'bg-blue-600/20 text-blue-100',
        },
        // One radius for every size, matching the card surface, so the sign
        // reads as the same shape family wherever it appears.
        size: {
            sm: 'size-10 rounded-lg',
            md: 'size-12 rounded-lg',
            lg: 'size-14 rounded-lg',
        },
    },
    defaultVariants: {
        variant: 'soft',
        size: 'md',
    },
});

const glyph = cva('shrink-0', {
    variants: {
        size: {
            sm: 'size-5',
            md: 'size-6',
            lg: 'size-7',
        },
    },
    defaultVariants: {
        size: 'md',
    },
});

interface SignTileProps extends VariantProps<typeof signTile> {
    icon: LucideIcon;
    className?: string;
}

/**
 * Road-sign-style icon container - a rounded blue square echoing the L-plate.
 * The recurring brand device for features, steps and benefits.
 */
export const SignTile = ({
    icon: Icon,
    variant,
    size,
    className,
}: SignTileProps) => (
    <div
        className={cn(signTile({ variant, size }), className)}
        aria-hidden="true"
    >
        <Icon className={glyph({ size })} />
    </div>
);

export { signTile as signTileVariants };
