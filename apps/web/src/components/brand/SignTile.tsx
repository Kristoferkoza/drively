import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

const signTile = cva('flex shrink-0 items-center justify-center', {
    variants: {
        variant: {
            // The "L" sign glows after dark: the solid variant gets a
            // static glow (no animation) from the --accent-glow token in
            // dark mode.
            solid: 'bg-blue-600 text-white shadow-sm dark:shadow-[0_0_16px_2px_var(--accent-glow)]',
            soft: 'bg-blue-600/10 text-info-text',
            onInk: 'bg-blue-600/20 text-blue-100',
        },
        size: {
            sm: 'size-10 rounded-lg',
            md: 'size-12 rounded-xl',
            lg: 'size-14 rounded-2xl',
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
