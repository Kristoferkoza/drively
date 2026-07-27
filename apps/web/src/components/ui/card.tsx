import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

// The "Tablica" identity (DESIGN.md §5): meaning is carried by edge and
// shape, not fill and shadow. A section surface has a 4px radius and zero
// shadow. A card nested inside a card stops being a card: it loses the
// box, leaving only a line and breathing room (selector
// [[data-slot=card]_&]).
const cardVariants = cva(
    'bg-card text-card-foreground relative flex flex-col rounded-sm border transition-all [[data-slot=card]_&]:rounded-none [[data-slot=card]_&]:border-x-0 [[data-slot=card]_&]:border-b-0 [[data-slot=card]_&]:bg-transparent',
    {
        variants: {
            variant: {
                default: '',
                interactive: 'hover:border-primary/60',
                summary: 'border-primary/20 bg-primary/5',
                compact: '',
                flat: 'border-transparent bg-transparent',
            },
            // Section marker: a vertical bar on the left edge of the card
            // that names the screen's subject, one per view, like a sign
            // on a roof. Color and glow are carried by the
            // --marker/--accent-glow tokens (in dark mode the marker
            // brightens and glows; static box-shadow, no animation).
            marker: {
                true: 'before:bg-marker before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-sm before:shadow-[0_0_12px_2px_var(--accent-glow)] before:content-[""]',
                false: '',
            },
        },
        defaultVariants: {
            variant: 'default',
            marker: false,
        },
    },
);

export type CardVariant = NonNullable<
    VariantProps<typeof cardVariants>['variant']
>;

const Card = ({
    className,
    variant,
    marker,
    ...props
}: React.ComponentProps<'div'> & VariantProps<typeof cardVariants>) => {
    return (
        <div
            data-slot="card"
            className={cn(cardVariants({ variant, marker }), className)}
            {...props}
        />
    );
};

const CardHeader = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="card-header"
            className={cn(
                '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 p-6 pb-0 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
                className,
            )}
            {...props}
        />
    );
};

/**
 * The name of the object a card is about.
 *
 * `as` exists because this rendered a plain `div`, so a card title looked like
 * a heading and was not one: screen-reader users navigating by heading skipped
 * every card on the page, and the outline DESIGN.md section 10 asks for had a
 * hole exactly where the sections are. The default stays `div` so no existing
 * screen changes by accident - a screen opts in with the level its own outline
 * calls for (a page whose title is an h1 gives its section cards h2).
 */
const CardTitle = ({
    className,
    as: Component = 'div',
    ...props
}: React.ComponentProps<'div'> & { as?: 'div' | 'h2' | 'h3' | 'h4' }) => {
    return (
        <Component
            data-slot="card-title"
            className={cn(
                'font-heading text-lg leading-none font-bold tracking-tight',
                className,
            )}
            {...props}
        />
    );
};

const CardDescription = ({
    className,
    ...props
}: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="card-description"
            className={cn('text-muted-foreground text-sm', className)}
            {...props}
        />
    );
};

const CardAction = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="card-action"
            className={cn(
                'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
                className,
            )}
            {...props}
        />
    );
};

const CardContent = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="card-content"
            className={cn('p-6 pt-3', className)}
            {...props}
        />
    );
};

const CardFooter = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
            data-slot="card-footer"
            className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
            {...props}
        />
    );
};

export {
    Card,
    CardHeader,
    CardFooter,
    CardTitle,
    CardAction,
    CardDescription,
    CardContent,
    cardVariants,
};
