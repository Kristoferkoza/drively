import { router } from 'expo-router';

import { NavRow, Text } from '@/components/ui';

import { type FeedTask } from './tasks';

// A row rather than a card: four cards filled the screen and none looked more urgent
// than the next, though the whole point of the feed is that the top one expires
// first. The old button label survives as the accessibility hint.
export function FeedTaskRow({ task }: { task: FeedTask }) {
    const { action } = task;

    return (
        <NavRow
            accessibilityLabel={`${task.title}. ${task.meta}`}
            accessibilityHint={action?.label}
            // The stripe carries the tone; the row underneath stays a plain surface.
            // Colour is a signal, not decoration (DESIGN.md §5).
            stripe={task.tone}
            onPress={action ? () => router.push(action.href) : undefined}
            className={task.settled ? 'opacity-70' : undefined}
        >
            <Text weight="bold" className="text-dense">
                {task.title}
            </Text>
            {task.meta && (
                <Text className="text-caption text-muted-foreground">
                    {task.meta}
                </Text>
            )}
        </NavRow>
    );
}
