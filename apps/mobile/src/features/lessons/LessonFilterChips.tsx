import { ScrollView } from 'react-native';

import { Chip } from '@/components/ui';

import { LESSON_FILTERS, type LessonFilterKey } from './lessonFilters';

/**
 * Horizontal filter chips.
 *
 * They scroll rather than wrap: four labels do not fit a narrow phone, and a
 * second row would push the list itself below the fold on the very screens
 * where the list is the point.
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
            {LESSON_FILTERS.map((option) => (
                <Chip
                    key={option.key}
                    label={option.label}
                    selected={option.key === active}
                    onPress={() => onChange(option.key)}
                />
            ))}
        </ScrollView>
    );
}
