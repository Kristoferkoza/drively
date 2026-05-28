import * as React from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

const baseButton = cn(
    'inline-flex items-center justify-center gap-2 rounded-md text-center font-bold',
    'transition-[background-color,color,border-color,box-shadow] duration-150 cursor-pointer',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-gray-500',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30',
    'focus-visible:ring-offset-2 focus-visible:ring-offset-white',
);

const buttonVariants = cva(baseButton, {
    variants: {
        variant: {
            default: cn(
                'bg-blue-600 text-white',
                'hover:bg-primary-hover active:bg-primary-active',
                'disabled:bg-gray-100',
            ),

            secondary: cn(
                'bg-purple-700 text-white',
                'hover:bg-secondary-hover active:bg-secondary-active',
                'disabled:bg-gray-100',
            ),

            success: cn(
                'bg-green-600 text-white',
                'hover:bg-success-hover active:bg-success-active',
                'disabled:bg-gray-100',
            ),

            destructive: cn(
                'bg-red-600 text-white',
                'hover:bg-destructive-hover active:bg-destructive-active',
                'disabled:bg-gray-100',
            ),

            outline: cn(
                'bg-white border border-gray-200 text-gray-950 font-normal',
                'hover:bg-gray-100 active:bg-gray-200',
                'disabled:bg-transparent disabled:border-gray-200',
            ),

            'destructive-outline': cn(
                'bg-white border border-red-600 text-red-600 font-normal',
                'hover:bg-red-100/70 active:bg-red-100/70',
                'disabled:bg-transparent disabled:border-gray-200',
            ),

            ghost: cn(
                'bg-transparent text-gray-950 font-normal',
                'hover:bg-gray-100 active:bg-gray-200',
            ),

            link: cn(
                'bg-transparent text-blue-600 font-normal outline-none',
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

function Button({
    className,
    variant,
    size,
    asChild = false,
    ...props
}: React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
    }) {
    const Comp = asChild ? Slot : 'button';

    return (
        <Comp
            data-slot="button"
            className={cn(buttonVariants({ variant, size }), className)}
            {...props}
        />
    );
}

export { Button, buttonVariants };
