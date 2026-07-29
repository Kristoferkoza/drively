import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

// The "Tablica" identity (DESIGN.md §5): meaning is carried by edge and
// shape, not fill and shadow. A section surface takes the base radius token
// (--radius-lg, 16px) exactly as the approved mockups draw it; the 4px
// corner made the cards read as square boxes and the owner rejected it in
// the phase 7 audit (note 2). A card nested inside a card stops being a
// card: it loses the box, leaving only a line and breathing room (selector
// [[data-slot=card]_&]).
// `min-w-0` because a card is a container, not a ruler: as a grid or flex item
// it defaults to `min-width: auto`, so one wide table inside it pushed its whole
// column past the viewport and the page grew a horizontal scrollbar. The table
// has its own scroller; the card must let it do the scrolling.
const cardVariants = cva(
    'bg-card text-card-foreground relative flex min-w-0 flex-col rounded-lg border transition-all [[data-slot=card]_&]:rounded-none [[data-slot=card]_&]:border-x-0 [[data-slot=card]_&]:border-b-0 [[data-slot=card]_&]:bg-transparent',
    {
        variants: {
            variant: {
                default: '',
                interactive: 'hover:border-primary/60',
                // Edge, not fill (DESIGN.md §5). A 5% blue wash over a page
                // that is already a cool near-white left the one card that
                // matters looking paler than the plain white cards around it:
                // the accent read as a stain rather than a mark. The surface is
                // now the normal card surface and the accent lives on the
                // border, where it stays legible in both themes.
                summary: 'border-primary/40',
                compact: '',
                flat: 'border-transparent bg-transparent',
            },
            // Section marker: a vertical bar on the left edge of the card
            // that names the screen's subject, one per view, like a sign on
            // a roof. Colour comes from the --marker token, which brightens
            // in dark. No glow: a blurred halo read as decoration and the
            // owner dropped it on 2026-07-27.
            marker: {
                // `overflow-hidden` clips the bar to the card's own corner:
                // a straight 3px strip against a 16px radius stuck out at the
                // top and bottom of the card.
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
 * Renders a real heading by default. Opting in was the previous rule and it
 * failed in practice: 121 of 127 call sites kept the plain `div`, so a reader
 * navigating by heading skipped every section of every screen. `h2` is the
 * right default because a card sits under the page title (`h1`); a card nested
 * inside another card passes `as="h3"`, and `as="div"` stays available for the
 * rare title that is not a section heading.
 */
const CardTitle = ({
    className,
    as: Component = 'h2',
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
