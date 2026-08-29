import { Text as RNText, type TextProps } from 'react-native';

import { cn } from '@/lib/cn';
import tokens from '@/theme/tokens.json';

type TextWeight = 'regular' | 'bold';

// NativeWind breaks a same-property tie by the order of the rules in the
// generated stylesheet, NOT by the order of the classes in `className`.
// Tailwind emits colour utilities alphabetically by token name, so a default
// colour baked into a primitive silently beats any override whose token sorts
// earlier: `text-foreground` (emitted at line 1484 of the generated CSS) wins
// over `text-destructive` (1479) no matter which is written last.
//
// Measured on a device, not assumed: with both classes present the rendered
// pixel is #1F2A37 (foreground) for border, card and destructive, and the
// override's own colour for muted-foreground and success. Reversing the class
// order changes nothing.
//
// So the default has to be withheld when the caller already names a colour.
// The token list comes from tokens.json rather than a regex guess, so
// `text-body` and `text-caption` are never mistaken for colours.
const COLOR_CLASSES = Object.keys(tokens.colors).map((name) => `text-${name}`);

function hasColour(className?: string): boolean {
    if (!className) return false;
    const classes = className.split(/\s+/);
    return COLOR_CLASSES.some((c) => classes.includes(c));
}

/** Applies `fallback` only when the caller has not named a colour of its own. */
const colour = (fallback: string, className?: string) =>
    hasColour(className) ? undefined : fallback;

// Weight-locked body text. Only 400/700 exist (the web bans every other weight),
// so we swap the concrete loaded font family instead of using RN fontWeight,
// which would not pick the bold TTF on its own.
export function Text({
    weight = 'regular',
    className,
    ...rest
}: TextProps & { weight?: TextWeight }) {
    return (
        <RNText
            className={cn(
                weight === 'bold' ? 'font-body-bold' : 'font-body',
                'text-body',
                colour('text-foreground', className),
                className,
            )}
            {...rest}
        />
    );
}

// Display/heading text (Archivo, bold). Defaults to the `display` role; a
// screen that needs a smaller heading names `text-title` or `text-section`.
export function Heading({ className, ...rest }: TextProps) {
    return (
        <RNText
            className={cn(
                'font-heading-bold text-display',
                colour('text-foreground', className),
                className,
            )}
            {...rest}
        />
    );
}

// Uppercase label (ADR "Tablica", point 3), parity with the `text-label`
// role from web globals.css: Archivo ~10px, letter-spaced, muted. The
// object's name stays the hero and does not get uppercased.
export function Label({ className, ...rest }: TextProps) {
    return (
        <RNText
            className={cn(
                // The tracking rides on the token now (L26-HYG-05), so it is
                // not repeated here; the family still has to be named, because
                // a fontWeight alone does not reach the bold TTF on RN.
                'font-heading-bold text-label uppercase',
                colour('text-muted-foreground', className),
                className,
            )}
            {...rest}
        />
    );
}
