import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { listHairlines } from './Group';
import { Text } from './Text';

// Literal classes, so NativeWind sees each one in the source.
const STRIPES = {
    primary: 'bg-primary',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    info: 'bg-info',
    success: 'bg-success',
} as const;

type NavRowProps = {
    /** A destination inside a Group carries one, a list row does not. */
    icon?: LucideIcon;
    /** Anything before the text column that is not a lone icon: an hours column, a status glyph. */
    leading?: ReactNode;
    /** Sits beside the label: the status somebody scans the column for. */
    badge?: ReactNode;
    description?: string;
    /** Further lines under the description, styled by the caller. */
    children?: ReactNode;
    /** Sits before the chevron: an unread count, a status, a short value. */
    trailing?: ReactNode;
    /** The one row a list marks, drawn in the gutter so the columns stay put. */
    stripe?: keyof typeof STRIPES;
    /** Without it the row is read as one element and shows no chevron: not a door. */
    onPress?: () => void;
    /** Off when the row holds a button of its own, so a screen reader can still reach it. */
    accessible?: boolean;
    /** Defaults to the description: what a tap does when the label does not say it. */
    accessibilityHint?: string;
    /** The promise of a destination; off for a tap that only acts in place. */
    chevron?: boolean;
    // The hairline under the row, on unless this is a Group's last. Same
    // contract as `Row`, so no call site has to invent the rule again. A list
    // has no Group around it, so its own first row asks for the top one.
    first?: boolean;
    last?: boolean;
    className?: string;
} & (
    | {
          label: string;
          /** Defaults to the label; a list row names its kind ("Pracownik Anna"). */
          accessibilityLabel?: string;
      }
    // A list row that sets its own title typography passes it as children and speaks for itself.
    | { label?: undefined; accessibilityLabel: string }
);

// The whole row is the target, not the label; `min-h-[56px]` stays past the
// 44 px floor even when the description is missing.
export function NavRow({
    icon: Icon,
    leading,
    label,
    badge,
    description,
    children,
    trailing,
    stripe,
    accessibilityLabel,
    onPress,
    accessible = true,
    accessibilityHint = description,
    chevron = Boolean(onPress),
    first = false,
    last = false,
    className,
}: NavRowProps) {
    const colors = useThemeColors();

    // Without a description the row is one line, so a taller min-height has to
    // centre it: `items-start` is only right once the row is two or three lines
    // tall, or a centred icon ends up beside the description, not the label.
    const singleLine = !description && !children;
    const rowClassName = cn(
        // px-5 matches Row, so a nav row and a plain row inside the same Group
        // start on the same vertical line.
        'relative min-h-[56px] flex-row gap-3 px-5 py-3',
        singleLine ? 'items-center' : 'items-start',
        listHairlines({ first, last }),
        className,
    );
    const spoken = accessibilityLabel ?? label;

    const content = (
        <>
            {stripe && (
                <View
                    testID="nav-row-stripe"
                    aria-hidden
                    className={cn(
                        'absolute bottom-0 left-0 top-0 w-1',
                        STRIPES[stripe],
                    )}
                />
            )}
            {/* The icon stands alone, without a filled disc (DESIGN.md §5: the edge carries the
                structure). The nudge centres a 20 px glyph on the first line of a multi-line row. */}
            {Icon ? (
                <View className={singleLine ? undefined : 'mt-0.5'}>
                    <Icon size={20} color={colors.primary} />
                </View>
            ) : (
                leading
            )}
            <View className="flex-1 gap-0.5">
                {label !== undefined &&
                    (badge ? (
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
                    ))}
                {description && (
                    <Text className="text-dense text-muted-foreground">
                        {description}
                    </Text>
                )}
                {children}
            </View>
            {/* The chevron belongs to the whole row, so it stays centred on it
                however many lines the description runs to. */}
            {(trailing || chevron) && (
                <View className="flex-row items-center gap-3 self-center">
                    {trailing}
                    {chevron && (
                        <ChevronRight
                            size={20}
                            color={colors['muted-foreground']}
                        />
                    )}
                </View>
            )}
        </>
    );

    if (!onPress) {
        return (
            <View
                accessible={accessible}
                accessibilityLabel={accessible ? spoken : undefined}
                className={rowClassName}
            >
                {content}
            </View>
        );
    }

    return (
        <Pressable
            accessible={accessible}
            accessibilityRole="button"
            accessibilityLabel={accessible ? spoken : undefined}
            accessibilityHint={accessibilityHint}
            onPress={onPress}
            className={cn(rowClassName, 'active:bg-muted')}
            // A state change, not motion (Button's own reasoning), so it is
            // exempt from the reduced-motion gate: `active:` alone lags on
            // native, this is immediate.
            style={({ pressed }) =>
                pressed ? { transform: [{ scale: 0.98 }] } : null
            }
        >
            {content}
        </Pressable>
    );
}
