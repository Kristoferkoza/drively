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
    onPress,
    className,
}: {
    icon: LucideIcon;
    label: string;
    description?: string;
    onPress: () => void;
    className?: string;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={description}
            onPress={onPress}
            className={cn(
                'min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-muted',
                className,
            )}
        >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Icon size={20} color={colors.primary} />
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{label}</Text>
                {description ? (
                    <Text className="text-sm text-muted-foreground">
                        {description}
                    </Text>
                ) : null}
            </View>
            <ChevronRight size={20} color={colors['muted-foreground']} />
        </Pressable>
    );
}
