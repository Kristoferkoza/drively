import { Pressable, View, type TextStyle } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { ProgressBar, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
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

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * One theory topic and how far through it the learner is.
 *
 * A row rather than a bordered box: a dozen topics as a dozen boxes is a dozen
 * borders and a screenful of padding, and the thing being compared down the
 * column is the count on the right, which only lines up when the rows do.
 */
export function CategoryRow({
    category,
    onPress,
    last = false,
}: {
    category: TheoryCategory;
    onPress: () => void;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const accent = colors[ACCENT[category.iconColor ?? 'navy'] ?? 'secondary'];

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${category.name}, ${category.completedQuestions} z ${category.totalQuestions} pytań`}
            className={cn(
                'gap-2 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-row items-center gap-3">
                <View
                    aria-hidden
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent }}
                />
                <Text weight="bold" className="flex-1">
                    {category.name}
                </Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {`${category.completedQuestions}/${category.totalQuestions}`}
                </Text>
                <ChevronRight size={18} color={colors['muted-foreground']} />
            </View>

            <Text className="text-dense text-muted-foreground">
                {category.description}
            </Text>

            <ProgressBar
                done={category.completedQuestions}
                total={category.totalQuestions}
                size="sm"
                color={accent}
            />
        </Pressable>
    );
}
