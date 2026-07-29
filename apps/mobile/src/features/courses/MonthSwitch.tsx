import { Pressable, View } from 'react-native';

import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Month header with previous/next arrows.
 *
 * The arrows are 44x44 even though the glyph is 20: on a phone the thumb aims
 * at a target, not at an icon. The summary under the label is optional, so the
 * header keeps its height whether or not the month has anything to count.
 */
export function MonthSwitch({
    label,
    summary,
    onPrevious,
    onNext,
}: {
    label: string;
    summary?: string;
    onPrevious: () => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-row items-center justify-between">
            <Arrow
                label="Poprzedni miesiąc"
                icon={ChevronLeft}
                onPress={onPrevious}
            />
            <View className="flex-1 items-center">
                <Text weight="bold">{label}</Text>
                {summary ? (
                    <Text className="text-xs text-muted-foreground">
                        {summary}
                    </Text>
                ) : null}
            </View>
            <Arrow
                label="Następny miesiąc"
                icon={ChevronRight}
                onPress={onNext}
            />
        </View>
    );
}

function Arrow({
    label,
    icon: Icon,
    onPress,
}: {
    label: string;
    icon: typeof ChevronLeft;
    onPress: () => void;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            className="h-11 w-11 items-center justify-center rounded-lg border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}
