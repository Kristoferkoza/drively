import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { ChevronRight } from 'lucide-react-native';

import { Text } from '@/components/ui';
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

// A row rather than a card: four cards filled the screen and none looked more
// urgent than the next, though the whole point of the feed is that the top one
// expires first. The row itself is the target, so an action per row does not
// multiply chrome by the item count; the old button label survives as the
// accessibility hint, because it says what the task is, not where it goes.
export function FeedTaskRow({ task }: { task: FeedTask }) {
    const colors = useThemeColors();
    const { action } = task;

    const body = (
        <>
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
            </View>

            {action && (
                <ChevronRight
                    size={20}
                    color={colors['muted-foreground']}
                    // The chevron repeats what the row's role already says.
                    aria-hidden
                />
            )}
        </>
    );

    const className = cn(
        'flex-row items-center gap-3 border-b border-border px-5 py-4',
        task.settled && 'opacity-70',
    );

    if (!action) {
        return (
            <View
                className={className}
                accessible
                accessibilityLabel={`${task.title}. ${task.meta}`}
            >
                {body}
            </View>
        );
    }

    return (
        <Pressable
            className={cn(className, 'active:bg-muted')}
            accessibilityRole="button"
            accessibilityLabel={`${task.title}. ${task.meta}`}
            accessibilityHint={action.label}
            onPress={() => router.push(action.href as never)}
        >
            {body}
        </Pressable>
    );
}
