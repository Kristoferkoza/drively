import { View } from 'react-native';

import { Check, Clock, Info, X, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import tokens from '@/theme/tokens.json';

import { Text } from './Text';

type BadgeVariant =
    'success' | 'warning' | 'destructive' | 'pending' | 'default';

// Mirrors the web Badge: each status variant carries its own default icon
// (success->check, warning->info, destructive->x, pending->clock).
const VARIANTS: Record<
    BadgeVariant,
    { container: string; label: string; icon: LucideIcon | null; color: string }
> = {
    success: {
        container: 'bg-success/10',
        label: 'text-success',
        icon: Check,
        color: tokens.colors.success,
    },
    warning: {
        container: 'bg-warning-bg',
        label: 'text-warning',
        icon: Info,
        color: tokens.colors.warning,
    },
    destructive: {
        container: 'bg-destructive/10',
        label: 'text-destructive',
        icon: X,
        color: tokens.colors.destructive,
    },
    pending: {
        container: 'bg-muted',
        label: 'text-muted-foreground',
        icon: Clock,
        color: tokens.colors['muted-foreground'],
    },
    default: {
        container: 'bg-muted',
        label: 'text-foreground',
        icon: null,
        color: tokens.colors.foreground,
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
            {Icon ? <Icon size={14} color={v.color} /> : null}
            <Text weight="bold" className={cn('text-xs', v.label)}>
                {children}
            </Text>
        </View>
    );
}
