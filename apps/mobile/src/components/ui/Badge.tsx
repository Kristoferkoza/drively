import { View } from 'react-native';

import {
    CheckCircle2,
    CircleX,
    Clock,
    TriangleAlert,
    type LucideIcon,
} from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { Text } from './Text';

type BadgeVariant =
    'success' | 'warning' | 'destructive' | 'pending' | 'secondary' | 'default';

// System statusów (L26-DS-07): ten sam ton ma ten sam glif na web i mobile —
// success = ✓ w kółku, warning = trójkąt ostrzegawczy, danger = ✗ w kółku,
// pending = zegar. Web lustruje tę mapę w components/ui/badge.tsx
// (BADGE_VARIANT_ICON); zmieniasz glif tam → zmień go też tu. Kolor ikony to
// klucz tokenu, więc rozwiązuje się w aktywnym motywie.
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
        icon: CheckCircle2,
        colorKey: 'success',
    },
    warning: {
        container: 'bg-warning-bg',
        label: 'text-warning',
        icon: TriangleAlert,
        colorKey: 'warning',
    },
    destructive: {
        container: 'bg-destructive/10',
        label: 'text-destructive',
        icon: CircleX,
        colorKey: 'destructive',
    },
    pending: {
        container: 'bg-muted',
        label: 'text-muted-foreground',
        icon: Clock,
        colorKey: 'muted-foreground',
    },
    secondary: {
        container: 'bg-secondary/10',
        label: 'text-secondary',
        icon: null,
        colorKey: 'secondary',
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
                'flex-row items-center gap-1 self-start rounded-sm px-2 py-1',
                v.container,
                className,
            )}
        >
            {Icon ? <Icon size={14} color={colors[v.colorKey]} /> : null}
            {/* Status mówi wersalikami jak etykieta — parytet web text-label. */}
            <Text
                weight="bold"
                className={cn(
                    'font-heading-bold text-label uppercase tracking-[1.1px]',
                    v.label,
                )}
            >
                {children}
            </Text>
        </View>
    );
}
