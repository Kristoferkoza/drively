import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { ChevronRight, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

import { Text } from './Text';

/**
 * A tappable row that opens another screen.
 *
 * The whole row is the target, not just the label: on a phone the thumb aims at
 * a band, not at a word. `min-h-[56px]` keeps it comfortably past the 44 px
 * floor even when the description is missing.
 */
export function NavRow({
    icon: Icon,
    label,
    description,
    trailing,
    onPress,
    last = false,
    className,
}: {
    icon: LucideIcon;
    label: string;
    description?: string;
    /** Sits before the chevron: an unread count, a status, a short value. */
    trailing?: ReactNode;
    onPress: () => void;
    /**
     * The hairline under the row, on unless this is a Group's last.
     *
     * Same contract as `Row`, and for the same reason: without it every call
     * site invents the rule, and this one had ended up spelled four ways,
     * including a Group of four nav rows with no rule between them at all.
     */
    last?: boolean;
    className?: string;
}) {
    const colors = useThemeColors();

    // Without a description the row is one line, and a taller min-height than
    // that line must centre it, not pin it to the top: `items-start` is only
    // right once a description makes the row two or three lines tall, so a
    // centred icon would end up beside the description rather than the label
    // it names.
    const singleLine = !description;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={description}
            onPress={onPress}
            className={cn(
                // px-5 matches Row, so a nav row and a plain row inside the
                // same Group start on the same vertical line.
                'min-h-[56px] flex-row gap-3 px-5 py-3 active:bg-muted',
                singleLine ? 'items-center' : 'items-start',
                !last && 'border-b border-border',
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
            <View className={singleLine ? undefined : 'mt-0.5'}>
                <Icon size={20} color={colors.primary} />
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{label}</Text>
                {description && (
                    <Text className="text-dense text-muted-foreground">
                        {description}
                    </Text>
                )}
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
