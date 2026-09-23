import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { listHairlines } from './Group';
import { Text } from './Text';

// The whole row is the target, not the label; `min-h-[56px]` stays past the
// 44 px floor even when the description is missing.
export function NavRow({
    icon: Icon,
    label,
    badge,
    description,
    children,
    trailing,
    accessibilityLabel,
    onPress,
    first = false,
    last = false,
    className,
}: {
    /** A destination inside a Group carries one, a list row does not. */
    icon?: LucideIcon;
    label: string;
    /** Sits beside the label: the status somebody scans the column for. */
    badge?: ReactNode;
    description?: string;
    /** Further lines under the description, styled by the caller. */
    children?: ReactNode;
    /** Sits before the chevron: an unread count, a status, a short value. */
    trailing?: ReactNode;
    /** Defaults to the label; a list row names its kind ("Pracownik Anna"). */
    accessibilityLabel?: string;
    onPress: () => void;
    // The hairline under the row, on unless this is a Group's last. Same
    // contract as `Row`, so no call site has to invent the rule again. A list
    // has no Group around it, so its own first row asks for the top one.
    first?: boolean;
    last?: boolean;
    className?: string;
}) {
    const colors = useThemeColors();

    // Without a description the row is one line, so a taller min-height has to
    // centre it: `items-start` is only right once the row is two or three lines
    // tall, or a centred icon ends up beside the description, not the label.
    const singleLine = !description && !children;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={description}
            onPress={onPress}
            className={cn(
                // px-5 matches Row, so a nav row and a plain row inside the
                // same Group start on the same vertical line.
                'min-h-[56px] flex-row gap-3 px-5 py-3 active:bg-muted',
                singleLine ? 'items-center' : 'items-start',
                listHairlines({ first, last }),
                className,
            )}
            // A state change, not motion (Button's own reasoning), so it is
            // exempt from the reduced-motion gate: `active:` alone lags on
            // native, this is immediate.
            style={({ pressed }) =>
                pressed ? { transform: [{ scale: 0.98 }] } : null
            }
        >
            {/* The icon stands on its own, without the grey disc it used to sit
                in. A filled circle behind every icon is the house style of every
                component kit, which is the look this app is getting away from
                (DESIGN.md §5: the edge carries the structure, not a fill).
                The nudge optically centres a 20 px glyph on the label's own line;
                once the row itself is centred, the row already does that job. */}
            {Icon && (
                <View className={singleLine ? undefined : 'mt-0.5'}>
                    <Icon size={20} color={colors.primary} />
                </View>
            )}
            <View className="flex-1 gap-0.5">
                {badge ? (
                    <View className="flex-row items-center gap-2">
                        {/* One line: a shrinking Text that wraps keeps the
                            wrapped layout on Android and paints the first line
                            only, so a two-word name lost its second word. */}
                        <Text
                            weight="bold"
                            className="shrink"
                            numberOfLines={1}
                        >
                            {label}
                        </Text>
                        {badge}
                    </View>
                ) : (
                    <Text weight="bold">{label}</Text>
                )}
                {description && (
                    <Text className="text-dense text-muted-foreground">
                        {description}
                    </Text>
                )}
                {children}
            </View>
            {/* The chevron belongs to the whole row, so it stays centred on it
                however many lines the description runs to. */}
            <View className="flex-row items-center gap-3 self-center">
                {trailing}
                <ChevronRight size={20} color={colors['muted-foreground']} />
            </View>
        </Pressable>
    );
}
