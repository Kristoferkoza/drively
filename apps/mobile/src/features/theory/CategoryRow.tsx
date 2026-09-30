import { View, type TextStyle } from 'react-native';

import { NavRow, ProgressBar, Text } from '@/components/ui';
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

// A row rather than a bordered box: a dozen topics as a dozen boxes is a dozen
// borders and a screenful of padding, and the thing compared down the column is
// the count on the right, which only lines up when the rows do.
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
        <NavRow
            label={category.name}
            description={category.description}
            accessibilityLabel={`${category.name}, ${category.completedQuestions} z ${category.totalQuestions} pytań`}
            onPress={onPress}
            last={last}
            // The nudge centres the 12 px dot on the name's line.
            leading={
                <View
                    aria-hidden
                    className="mt-1.5 h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent }}
                />
            }
            trailing={
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {`${category.completedQuestions}/${category.totalQuestions}`}
                </Text>
            }
        >
            <View className="pt-1.5">
                <ProgressBar
                    done={category.completedQuestions}
                    total={category.totalQuestions}
                    size="sm"
                    color={accent}
                />
            </View>
        </NavRow>
    );
}
