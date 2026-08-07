import {
    ActivityIndicator,
    Pressable,
    type PressableProps,
} from 'react-native';

import { cn } from '@/lib/cn';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { Text } from './Text';

type ButtonVariant =
    'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg';

const CONTAINER: Record<ButtonVariant, string> = {
    primary: 'bg-primary active:bg-primary-hover',
    secondary: 'bg-secondary active:opacity-90',
    outline: 'border border-input bg-surface active:bg-muted',
    ghost: 'bg-transparent active:bg-muted',
    destructive: 'bg-destructive active:opacity-90',
};

const LABEL: Record<ButtonVariant, string> = {
    primary: 'text-primary-foreground',
    secondary: 'text-primary-foreground',
    outline: 'text-foreground',
    ghost: 'text-foreground',
    destructive: 'text-primary-foreground',
};

// ActivityIndicator takes a raw color, not a class -> resolve a token key
// against the active (light/dark) scheme at render time.
const SPINNER: Record<ButtonVariant, keyof ThemeColors> = {
    primary: 'primary-foreground',
    secondary: 'primary-foreground',
    outline: 'foreground',
    ghost: 'foreground',
    destructive: 'primary-foreground',
};

// min-h keeps every size at/above the 44 px touch target `DESIGN.md` requires.
// `sm` is the small-*looking* button, not the small target: it keeps the same
// floor as `md` and differs by padding and label size, because the retry button
// under a failed query is `sm` and missing it is how a user gets stuck.
//
// Pixels, not the spacing scale: NativeWind resolves `rem` against 14 on native,
// so `min-h-11` would land at 38.5 dp. See `Chip.tsx` for the measurement.
const SIZE: Record<ButtonSize, string> = {
    sm: 'min-h-[44px] px-4 py-2',
    md: 'min-h-[44px] px-5 py-3',
    lg: 'min-h-[52px] px-6 py-4',
};

export function Button({
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled,
    className,
    ...rest
}: PressableProps & {
    children: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
}) {
    const colors = useThemeColors();
    const isDisabled = Boolean(disabled) || loading;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled, busy: loading }}
            disabled={isDisabled}
            className={cn(
                'flex-row items-center justify-center rounded-lg',
                CONTAINER[variant],
                SIZE[size],
                isDisabled && 'opacity-60',
                className,
            )}
            {...rest}
        >
            {loading ? (
                <ActivityIndicator color={colors[SPINNER[variant]]} />
            ) : (
                <Text
                    weight="bold"
                    className={cn(LABEL[variant], size === 'sm' && 'text-sm')}
                >
                    {children}
                </Text>
            )}
        </Pressable>
    );
}
