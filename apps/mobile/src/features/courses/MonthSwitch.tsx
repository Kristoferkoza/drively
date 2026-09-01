import { Pressable, View } from 'react-native';

import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Month header with previous/next arrows.
 *
 * The arrows are 44x44 even though the glyph is 20: on a phone the thumb aims
 * at a target, not at an icon.
 */
export function MonthSwitch({
    label,
    onPrevious,
    onNext,
}: {
    label: string;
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
            // `md`, not `lg`: the radius follows the nesting, and a
            // control standing on a surface is not itself a surface
            // (DESIGN.md §5). The identical stepper on the school
            // schedule already spelled it this way.
            className="h-[44px] w-[44px] items-center justify-center rounded-md border border-border active:bg-muted"
        >
            <Icon size={20} color={colors.foreground} />
        </Pressable>
    );
}
