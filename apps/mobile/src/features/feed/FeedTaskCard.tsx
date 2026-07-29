import { View } from 'react-native';
import { router } from 'expo-router';

import { Button, Card, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useThemeColors, type ThemeColors } from '@/theme/useThemeColors';

import { type FeedTask, type FeedTaskTone } from './tasks';

// The marker carries the tone; the card underneath stays a plain surface. Same
// grammar as the web calendar and the school hub: colour is a signal, not
// decoration (DESIGN.md §5).
const MARKER_TOKEN: Record<FeedTaskTone, keyof ThemeColors> = {
    primary: 'primary',
    warning: 'warning',
    info: 'info',
    success: 'success',
};

export function FeedTaskCard({ task }: { task: FeedTask }) {
    const colors = useThemeColors();

    return (
        <Card
            className={cn('flex-row gap-3', task.settled && 'opacity-70')}
            accessible
            accessibilityLabel={`${task.title}. ${task.meta}`}
        >
            <View
                aria-hidden
                className="mt-1 h-3 w-3 rounded-sm"
                style={{ backgroundColor: colors[MARKER_TOKEN[task.tone]] }}
            />
            <View className="flex-1 gap-1">
                <Text weight="bold">{task.title}</Text>
                {task.meta ? (
                    <Text className="text-sm text-muted-foreground">
                        {task.meta}
                    </Text>
                ) : null}
                {task.actions.length > 0 ? (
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
                ) : null}
            </View>
        </Card>
    );
}
