import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { type TheoryCategory } from './api';

// Backend iconColor -> a token accent (mirrors the web colour map; unknown ->
// navy/secondary, same fallback as web).
const ACCENT: Record<string, keyof ThemeColors> = {
    blue: 'primary',
    navy: 'secondary',
    yellow: 'warning',
    red: 'destructive',
    green: 'success',
    gray: 'muted-foreground',
};

export function CategoryCard({
    category,
    onPress,
}: {
    category: TheoryCategory;
    onPress: () => void;
}) {
    const colors = useThemeColors();
    const accent = colors[ACCENT[category.iconColor ?? 'navy'] ?? 'secondary'];
    const pct =
        category.totalQuestions > 0
            ? Math.min(
                  100,
                  Math.round(
                      (category.completedQuestions / category.totalQuestions) *
                          100,
                  ),
              )
            : 0;

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            className="gap-2 rounded-lg border border-border bg-card p-4 active:bg-muted"
        >
            <View className="flex-row items-center gap-3">
                <View
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent }}
                />
                <Text weight="bold" className="flex-1">
                    {category.name}
                </Text>
                <Text className="text-xs text-muted-foreground">
                    {category.completedQuestions}/{category.totalQuestions}
                </Text>
                <ChevronRight size={18} color={colors['muted-foreground']} />
            </View>
            <Text className="text-sm text-muted-foreground">
                {category.description}
            </Text>
            <View className="h-1.5 overflow-hidden rounded-full bg-muted">
                <View
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: accent }}
                />
            </View>
        </Pressable>
    );
}
