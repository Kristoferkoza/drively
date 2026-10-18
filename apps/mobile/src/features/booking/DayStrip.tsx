import { Pressable, View, type TextStyle } from 'react-native';

import { HScroll, Label, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDayHeader, formatShortWeekday } from '@/lib/date';
import { plural } from '@/lib/plural';

import { type BookableSlotDay } from './api';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The window at a glance: a dot is a day the list below has times for, and a tap
// jumps there. It reads the list's own days, so a dot never promises a day the
// list does not show.
export function DayStrip({
    days,
    onPick,
}: {
    days: BookableSlotDay[];
    onPick: (date: string) => void;
}) {
    return (
        <HScroll contentClassName="gap-1 px-5" testID="booking-day-strip">
            {days.map((day) => {
                const count = day.slots.length;
                const marked = count > 0;
                return (
                    <Pressable
                        key={day.date}
                        accessibilityRole="button"
                        accessibilityLabel={`${formatDayHeader(day.date)}, ${
                            marked
                                ? `${count} ${plural(count, 'wolny termin', 'wolne terminy', 'wolnych terminów')}`
                                : 'brak wolnych terminów'
                        }`}
                        accessibilityState={{ disabled: !marked }}
                        disabled={!marked}
                        onPress={() => onPick(day.date)}
                        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-1 py-1 active:bg-muted"
                    >
                        <Label>{formatShortWeekday(day.date)}</Label>
                        <Text
                            weight={marked ? 'bold' : 'regular'}
                            className={
                                marked ? undefined : 'text-muted-foreground'
                            }
                            style={TABULAR}
                        >
                            {day.date.slice(8, 10)}
                        </Text>
                        <View
                            aria-hidden
                            className={cn(
                                'mt-0.5 h-[6px] w-[6px] rounded-full',
                                marked ? 'bg-primary' : 'bg-transparent',
                            )}
                        />
                    </Pressable>
                );
            })}
        </HScroll>
    );
}
