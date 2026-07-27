import { Text as RNText, type TextProps } from 'react-native';

import { cn } from '@/lib/cn';

type TextWeight = 'regular' | 'bold';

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
                'text-base text-foreground',
                className,
            )}
            {...rest}
        />
    );
}

// Display/heading text (Archivo, bold). Override size via className (defaults 2xl).
export function Heading({ className, ...rest }: TextProps) {
    return (
        <RNText
            className={cn(
                'font-heading-bold text-2xl text-foreground',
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
                'font-heading-bold text-label uppercase tracking-[1.1px] text-muted-foreground',
                className,
            )}
            {...rest}
        />
    );
}
