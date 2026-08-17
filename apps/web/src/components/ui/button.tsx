import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { Slot } from 'radix-ui';

import { cn } from '@/lib/cn';

const baseButton = cn(
    'inline-flex items-center justify-center gap-2 rounded-md text-center font-bold',
    'transition-[background-color,color,border-color] duration-150 ease-out cursor-pointer',
    'disabled:pointer-events-none disabled:cursor-not-allowed disabled:text-muted-foreground',
    // One focus recipe for the whole product: opaque, brand-coloured, offset
    // from the box so focusing never resizes the button.
    'focus-visible:focus-ring',
    // A slot-rendered anchor cannot be `disabled`, so blocking is expressed
    // through aria as well and pointer events are cut for both.
    'aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed',
    'motion-reduce:transition-none',
);

const buttonVariants = cva(baseButton, {
    variants: {
        variant: {
            default: cn(
                'bg-blue-600 text-white ',
                'hover:bg-primary-hover ',
                'active:bg-primary-active ',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            secondary: cn(
                'bg-navy-700 text-white ',
                'hover:bg-secondary-hover ',
                'active:bg-secondary-active ',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            success: cn(
                'bg-green-600 text-white ',
                'hover:bg-success-hover ',
                'active:bg-success-active ',
                'disabled:bg-muted disabled:shadow-none disabled:translate-y-0',
            ),

            destructive: cn(
                'bg-red-600 text-white ',
                'hover:bg-destructive-hover ',
                'active:bg-destructive-active ',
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
        // Heights are pinned with `min-h`, not with padding alone: a border no
        // longer changes the height, and a label that wraps can still grow the
        // button instead of overflowing it.
        //
        // The two small sizes grow to 44 px below the `sm` breakpoint, because
        // that is the touch target `DESIGN.md` asks for and a finger does not
        // care which size the layout chose. It belongs here rather than at the
        // call sites: nine of them had already written `max-sm:min-h-11` by
        // hand, which meant every other one silently broke the rule.
        size: {
            default: 'min-h-12 px-8 py-3 text-base has-[>svg]:px-6',
            sm: 'min-h-10 max-sm:min-h-11 px-6 py-2 text-sm has-[>svg]:px-4',
            xs: 'min-h-9 max-sm:min-h-11 px-4 py-2 text-sm has-[>svg]:px-4',
            circle: 'size-11 rounded-full p-0',
        },
    },
    defaultVariants: {
        variant: 'default',
        size: 'default',
    },
});

type ButtonIcon = React.ComponentType<React.SVGProps<SVGSVGElement>>;

interface ButtonGlyphProps {
    loading: boolean;
    icon?: ButtonIcon;
    className?: string;
}

/**
 * The glyph slot: the icon, or a spinner while the action is pending.
 *
 * Under reduced motion the spinner stops turning but stays visible, so the
 * pending state never lives in movement alone (DESIGN.md, motion language).
 *
 * The spinner is announced, not hidden. Every call site that used to hand-roll
 * `{pending ? <Spinner /> : <Icon />}` was passing the `Spinner` component, which
 * carries `role="status"` and the Polish name "Ładowanie", so a screen reader
 * heard the pending state. `aria-busy` on the button does not replace it: the
 * button is disabled while loading, so its name and state are never read.
 * Hiding the spinner here would have deleted that announcement from 43 buttons
 * at once, which is what the review of 2026-08-08 caught.
 */
const ButtonGlyph = ({ loading, icon: Icon, className }: ButtonGlyphProps) => {
    const glyphClassName = cn('size-4 shrink-0 text-current', className);

    if (loading) {
        return (
            <Loader2
                role="status"
                aria-label="Ładowanie"
                className={cn(
                    glyphClassName,
                    'animate-spin motion-reduce:animate-none',
                )}
            />
        );
    }

    if (!Icon) return null;

    return <Icon aria-hidden="true" className={glyphClassName} />;
};

type ButtonProps = React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
        /**
         * Swaps the glyph for a spinner and marks the button busy.
         *
         * Implies `disabled`, so there is no need to pass both. Keep `disabled`
         * for conditions unrelated to the pending action, e.g. an invalid form.
         */
        loading?: boolean;
        /** Rendered inside the button, with one size for the whole product. */
        icon?: ButtonIcon;
        /** Which side of the label the glyph sits on. */
        iconPosition?: 'start' | 'end';
        iconClassName?: string;
    };

const Button = ({
    className,
    variant,
    size,
    asChild = false,
    disabled,
    loading = false,
    icon,
    iconPosition = 'start',
    iconClassName,
    onClick,
    tabIndex,
    children,
    ...props
}: ButtonProps) => {
    const Comp = asChild ? Slot.Root : 'button';
    const isBlocked = disabled || loading;
    const glyph =
        loading || icon ? (
            <ButtonGlyph
                loading={loading}
                icon={icon}
                className={iconClassName}
            />
        ) : null;

    return (
        <Comp
            data-slot="button"
            data-loading={loading || undefined}
            // `disabled` is invalid on the element `asChild` renders (usually an
            // anchor), so blocking is carried by aria, by dropping the handler
            // and by taking the element out of the tab order.
            disabled={asChild ? undefined : isBlocked}
            aria-disabled={isBlocked || undefined}
            aria-busy={loading || undefined}
            onClick={isBlocked ? undefined : onClick}
            tabIndex={asChild && isBlocked ? -1 : tabIndex}
            className={cn(buttonVariants({ variant, size }), className)}
            {...props}
        >
            {iconPosition === 'start' ? glyph : null}
            <Slot.Slottable>{children}</Slot.Slottable>
            {iconPosition === 'end' ? glyph : null}
        </Comp>
    );
};

export { Button, buttonVariants };
