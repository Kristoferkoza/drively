import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/cn';

// Tożsamość „Tablica" (DESIGN.md §5): znaczenie niosą krawędź i kształt, nie
// wypełnienie i cień — powierzchnia sekcji ma promień 4 px i zero cienia.
// Karta zagnieżdżona w karcie przestaje być kartą: traci pudełko, zostaje
// linia i oddech (selektor [[data-slot=card]_&]).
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
            // Marker sekcji: pionowy pasek na lewej krawędzi karty nazywającej
            // obiekt ekranu — jedna na widok, jak tablica na dachu. Kolor i
            // poświatę niosą tokeny --marker/--accent-glow (w dark marker
            // jaśnieje i świeci; statyczny box-shadow, bez animacji).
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

const CardTitle = ({ className, ...props }: React.ComponentProps<'div'>) => {
    return (
        <div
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
