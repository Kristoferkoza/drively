import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';

import { LESSON_FILTERS, type LessonFilterKey } from './lessonFilters';

/**
 * Horizontal filter chips.
 *
 * They scroll rather than wrap: four labels do not fit a narrow phone, and a
 * second row would push the list itself below the fold on the very screens
 * where the list is the point. `min-h-[40px]` keeps each chip tappable.
 */
export function LessonFilterChips({
    active,
    onChange,
}: {
    active: LessonFilterKey;
    onChange: (key: LessonFilterKey) => void;
}) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 pr-6"
        >
            {LESSON_FILTERS.map((option) => {
                const selected = option.key === active;
                return (
                    <Pressable
                        key={option.key}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={option.label}
                        onPress={() => onChange(option.key)}
                        className={cn(
                            'min-h-[40px] justify-center rounded-full border px-4',
                            selected
                                ? 'border-primary bg-primary'
                                : 'border-border bg-surface active:bg-muted',
                        )}
                    >
                        <Text
                            weight="bold"
                            className={cn(
                                'text-sm',
                                selected
                                    ? 'text-primary-foreground'
                                    : 'text-foreground',
                            )}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}
