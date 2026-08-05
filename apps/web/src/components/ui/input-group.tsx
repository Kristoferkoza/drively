'use client';

import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { cn } from '@/lib/cn';

const InputGroup = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="input-group"
            role="group"
            className={cn(
                'group/input-group border-input dark:bg-input/30 relative flex w-full items-center overflow-hidden rounded-md border bg-white transition-[color,box-shadow] outline-none',
                'min-w-0 has-[>textarea]:h-auto',

                // Variants based on alignment.
                'has-[>[data-align=inline-start]]:[&>input]:pl-2 has-[>[data-align=inline-start]]:[&>textarea]:pl-2',
                'has-[>[data-align=inline-end]]:[&>input]:pr-2 has-[>[data-align=inline-end]]:[&>textarea]:pr-2',
                'has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=block-start]]:[&>textarea]:pb-3',
                'has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-end]]:[&>textarea]:pt-3',

                // Focus state.
                'has-[[data-slot=input-group-control]:focus-visible]:focus-ring',

                // Error state.
                'has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[[data-slot][aria-invalid=true]]:border-destructive',

                // Disabled state (make the whole group feel disabled).
                'has-[[data-slot=input-group-control]:disabled]:cursor-not-allowed has-[[data-slot=input-group-control]:disabled]:opacity-60',

                className,
            )}
            {...props}
        />
    );
};

// The three radii below were `calc(var(--radius) - 5px)`, carried over from
// upstream shadcn where `--radius` is a different value. Here it resolves to
// 11px, a step the scale does not have, on controls sitting inside a 16px card.
// `rounded-md` is the scale's own answer for controls and inner boxes (8px).
const inputGroupAddonVariants = cva(
    "text-muted-foreground flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-bold select-none [&>svg:not([class*='size-'])]:size-4 [&>kbd]:rounded-md group-data-[disabled=true]/input-group:opacity-50",
    {
        variants: {
            align: {
                'inline-start':
                    'order-first pl-3 has-[>button]:ml-[-0.45rem] has-[>kbd]:ml-[-0.35rem]',
                'inline-end':
                    'order-last pr-3 has-[>button]:mr-[-0.45rem] has-[>kbd]:mr-[-0.35rem]',
                'block-start':
                    'order-first w-full justify-start px-3 pt-3 [.border-b]:pb-3 group-has-[>input]/input-group:pt-2.5',
                'block-end':
                    'order-last w-full justify-start px-3 pb-3 [.border-t]:pt-3 group-has-[>input]/input-group:pb-2.5',
            },
        },
        defaultVariants: {
            align: 'inline-start',
        },
    },
);

const InputGroupAddon = ({
    className,
    align = 'inline-start',
    onPointerDown,
    ...props
}: React.ComponentProps<'div'> &
    VariantProps<typeof inputGroupAddonVariants>) => {
    const handlePointerDown: React.PointerEventHandler<HTMLDivElement> = (
        e,
    ) => {
        onPointerDown?.(e);

        if (e.defaultPrevented || e.button !== 0) return;

        if (
            e.target instanceof Element &&
            e.target.closest(
                'a, button, input, select, textarea, [role="button"]',
            )
        ) {
            return;
        }

        const control = e.currentTarget.parentElement?.querySelector<
            HTMLInputElement | HTMLTextAreaElement
        >('[data-slot="input-group-control"]');

        if (!control || control.disabled) return;

        e.preventDefault();
        control.focus();
    };

    return (
        <div
            data-slot="input-group-addon"
            data-align={align}
            className={cn(inputGroupAddonVariants({ align }), className)}
            onPointerDown={handlePointerDown}
            {...props}
        />
    );
};

const inputGroupButtonVariants = cva(
    'text-sm shadow-none flex gap-2 items-center',
    {
        variants: {
            size: {
                xs: "h-6 gap-1 px-2 rounded-md [&>svg:not([class*='size-'])]:size-3.5 has-[>svg]:px-2",
                sm: 'h-8 px-2.5 gap-1.5 rounded-md has-[>svg]:px-2.5',
                'icon-xs': 'size-6 rounded-md p-0 has-[>svg]:p-0',
                'icon-sm': 'size-8 p-0 has-[>svg]:p-0',
            },
        },
        defaultVariants: {
            size: 'xs',
        },
    },
);

const InputGroupButton = ({
    className,
    type = 'button',
    variant = 'ghost',
    size = 'xs',
    ...props
}: Omit<React.ComponentProps<typeof Button>, 'size'> &
    VariantProps<typeof inputGroupButtonVariants>) => {
    return (
        <Button
            type={type}
            data-size={size}
            variant={variant}
            className={cn(inputGroupButtonVariants({ size }), className)}
            {...props}
        />
    );
};

const InputGroupText = ({
    className,
    ...props
}: React.ComponentProps<'span'>) => {
    return (
        <span
            className={cn(
                "text-muted-foreground flex items-center gap-2 text-sm [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
                className,
            )}
            {...props}
        />
    );
};

const InputGroupInput = ({
    className,
    ...props
}: React.ComponentProps<'input'>) => {
    return (
        <Input
            {...props}
            data-slot="input-group-control"
            className={cn(
                'flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent',
                className,
            )}
        />
    );
};

const InputGroupTextarea = ({
    className,
    ...props
}: React.ComponentProps<'textarea'>) => {
    return (
        <Textarea
            {...props}
            data-slot="input-group-control"
            className={cn(
                'flex-1 resize-none rounded-none border-0 bg-transparent py-3 shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent',
                className,
            )}
        />
    );
};

export {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupText,
    InputGroupInput,
    InputGroupTextarea,
};
