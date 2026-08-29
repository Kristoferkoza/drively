import { View } from 'react-native';
import { router } from 'expo-router';

import { Button, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { type FeedTask, type FeedTaskTone } from './tasks';

// The marker carries the tone; the row underneath stays a plain surface. Same
// grammar as the school hub: colour is a signal, not decoration (DESIGN.md §5).
const MARKER_TOKEN: Record<FeedTaskTone, keyof ThemeColors> = {
    primary: 'primary',
    warning: 'warning',
    info: 'info',
    success: 'success',
};

/**
 * One thing the learner has to deal with, as a row rather than a card.
 *
 * This used to be a Card, which meant the feed was a stack of identical
 * rounded rectangles: four of them filled the screen and none looked more
 * urgent than the next, even though the whole point of the feed is that the
 * top one expires first. A row with a tone stripe keeps the ranking and fits
 * the whole list without scrolling.
 */
export function FeedTaskRow({ task }: { task: FeedTask }) {
    const colors = useThemeColors();

    return (
        <View
            className={cn(
                'flex-row gap-3 border-b border-border px-5 py-4',
                task.settled && 'opacity-70',
            )}
            accessible
            accessibilityLabel={`${task.title}. ${task.meta}`}
        >
            <View
                testID="feed-task-tone"
                aria-hidden
                className="w-1 rounded-sm"
                style={{
                    backgroundColor: colors[MARKER_TOKEN[task.tone]],
                    // A stripe as tall as its row, not a dot: the row is the
                    // unit, so the signal spans it.
                    minHeight: 40,
                }}
            />

            <View className="flex-1 gap-0.5">
                <Text weight="bold" className="text-dense">
                    {task.title}
                </Text>
                {task.meta && (
                    <Text className="text-caption text-muted-foreground">
                        {task.meta}
                    </Text>
                )}
                {task.actions.length > 0 && (
                    <View className="mt-2 flex-row flex-wrap gap-2">
                        {task.actions.map((action, index) => (
                            <Button
                                key={action.href + action.label}
                                size="sm"
                                variant={index === 0 ? 'primary' : 'outline'}
                                onPress={() =>
                                    router.push(action.href as never)
                                }
                            >
                                {action.label}
                            </Button>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
}
