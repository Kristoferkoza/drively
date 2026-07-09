import * as React from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

const baseButton = cn(
    'inline-flex items-center justify-center gap-2 rounded-md text-center font-bold',
    'transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-out cursor-pointer',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-muted-foreground',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/35',
    'focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    // subtle physical lift on filled variants; never affects layout (transform only)
    'active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none',
);

const buttonVariants = cva(baseButton, {
    variants: {
        variant: {
            default: cn(
                'bg-blue-600 text-white shadow-sm',
                'hover:bg-primary-hover hover:-translate-y-px hover:shadow-card-hover',
                'active:bg-primary-active active:shadow-sm',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            secondary: cn(
                'bg-navy-700 text-white shadow-sm',
                'hover:bg-secondary-hover hover:-translate-y-px hover:shadow-card-hover',
                'active:bg-secondary-active active:shadow-sm',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            success: cn(
                'bg-green-600 text-white shadow-sm',
                'hover:bg-success-hover hover:-translate-y-px hover:shadow-card-hover',
                'active:bg-success-active active:shadow-sm',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            destructive: cn(
                'bg-red-600 text-white shadow-sm',
                'hover:bg-destructive-hover hover:-translate-y-px hover:shadow-card-hover',
                'active:bg-destructive-active active:shadow-sm',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            outline: cn(
                'bg-surface border-border text-foreground border font-normal',
                'hover:bg-muted active:bg-accent',
                'disabled:bg-transparent disabled:border-border',
            ),

            'destructive-outline': cn(
                'bg-surface border-red-600 text-danger-text border font-normal',
                'hover:bg-red-600/10 active:bg-red-600/10',
                'disabled:bg-transparent disabled:border-border',
            ),

            ghost: cn(
                'bg-transparent text-foreground font-normal',
                'hover:bg-muted active:bg-accent',
            ),

            link: cn(
                'bg-transparent text-info-text font-normal',
                'underline-offset-4 hover:underline',
                'active:text-primary-active',
                'disabled:no-underline',
            ),
        },
        size: {
            default: 'px-8 py-3 text-base has-[>svg]:px-6',
            sm: 'px-6 py-2 text-sm has-[>svg]:px-4',
            xs: 'px-4 py-2 text-sm has-[>svg]:px-4',
            circle: 'size-11 rounded-full p-0',
        },
    },
    defaultVariants: {
        variant: 'default',
        size: 'default',
    },
});

const Button = ({
    className,
    variant,
    size,
    asChild = false,
    ...props
}: React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
    }) => {
    const Comp = asChild ? Slot : 'button';

    return (
        <Comp
            data-slot="button"
            className={cn(buttonVariants({ variant, size }), className)}
            {...props}
        />
    );
};

export { Button, buttonVariants };
