import { View } from 'react-native';

import { Check, Clock, Info, X, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { Text } from './Text';

type BadgeVariant =
    'success' | 'warning' | 'destructive' | 'pending' | 'default';

// Mirrors the web Badge: each status variant carries its own default icon
// (success->check, warning->info, destructive->x, pending->clock). The icon
// color is a token key so it resolves against the active (light/dark) scheme.
const VARIANTS: Record<
    BadgeVariant,
    {
        container: string;
        label: string;
        icon: LucideIcon | null;
        colorKey: keyof ThemeColors;
    }
> = {
    success: {
        container: 'bg-success/10',
        label: 'text-success',
        icon: Check,
        colorKey: 'success',
    },
    warning: {
        container: 'bg-warning-bg',
        label: 'text-warning',
        icon: Info,
        colorKey: 'warning',
    },
    destructive: {
        container: 'bg-destructive/10',
        label: 'text-destructive',
        icon: X,
        colorKey: 'destructive',
    },
    pending: {
        container: 'bg-muted',
        label: 'text-muted-foreground',
        icon: Clock,
        colorKey: 'muted-foreground',
    },
    default: {
        container: 'bg-muted',
        label: 'text-foreground',
        icon: null,
        colorKey: 'foreground',
    },
};

export function Badge({
    children,
    variant = 'default',
    className,
}: {
    children: string;
    variant?: BadgeVariant;
    className?: string;
}) {
    const colors = useThemeColors();
    const v = VARIANTS[variant];
    const Icon = v.icon;
    return (
        <View
            className={cn(
                'flex-row items-center gap-1 self-start rounded-md px-2 py-1',
                v.container,
                className,
            )}
        >
            {Icon ? <Icon size={14} color={colors[v.colorKey]} /> : null}
            <Text weight="bold" className={cn('text-xs', v.label)}>
                {children}
            </Text>
        </View>
    );
}
