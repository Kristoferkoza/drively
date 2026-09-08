import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

// Meaning is carried by edge and shape rather than fill and shadow
// (DESIGN.md §5), and a card nested in a card stops being one: it keeps the
// line and the breathing room, loses the box.
//
// `min-w-0` because a grid or flex item defaults to `min-width: auto`, so one
// wide table inside pushed its whole column past the viewport. The table has
// its own scroller.
const cardVariants = cva(
    'bg-card text-card-foreground relative flex min-w-0 flex-col rounded-lg border transition-all [[data-slot=card]_&]:rounded-none [[data-slot=card]_&]:border-x-0 [[data-slot=card]_&]:border-b-0 [[data-slot=card]_&]:bg-transparent',
    {
        variants: {
            variant: {
                default: '',
                interactive: 'hover:border-primary/60',
                // Edge, not fill: a wash over a page that is already a cool
                // near-white read as a stain rather than a mark.
                summary: 'border-primary/40',
                compact: '',
                flat: 'border-transparent bg-transparent',
            },
            // The bar that names the screen's subject, one per view. Its
            // colour is the --marker token, which brightens in dark.
            marker: {
                // `overflow-hidden` clips the bar to the card's radius, which
                // a straight strip otherwise sticks out of.
                true: 'overflow-hidden before:bg-marker before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:content-[""]',
                false: '',
            },
        },
        defaultVariants: {
            variant: 'default',
            marker: false,
        },
    },
);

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
 * Renders a real heading by default. Opting in was the previous rule and it
 * failed in practice: 121 of 127 call sites kept the plain `div`, so a reader
 * navigating by heading skipped every section of every screen. `h2` is the
 * right default because a card sits under the page title (`h1`); a card nested
 * inside another card passes `as="h3"`, and `as="div"` stays available for the
 * rare title that is not a section heading. `as="h1"` is for a screen whose
 * card is the whole page, such as the consent gate, which has no page title
 * above it.
 */
const CardTitle = ({
    className,
    as: Component = 'h2',
    ...props
}: React.ComponentProps<'div'> & {
    as?: 'div' | 'h1' | 'h2' | 'h3' | 'h4';
}) => {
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

export {
    Card,
    CardHeader,
    CardTitle,
    CardAction,
    CardDescription,
    CardContent,
    cardVariants,
};
