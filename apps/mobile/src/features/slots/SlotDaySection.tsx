import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDayHeader } from '@/lib/date';

import { type ProposedDay } from './api';
import { slotKey } from './selection';

// Selected is the default state, so the pills read as what will be published. A day
// that proposed nothing shows the backend's own reason rather than disappearing:
// an instructor wondering why Thursday is missing needs the sentence.
export function DaySection({
    day,
    selected,
    disabled,
    onToggle,
}: {
    day: ProposedDay;
    selected: Set<string>;
    disabled: boolean;
    onToggle: (key: string) => void;
}) {
    return (
        <View className="gap-2">
            <Text
                weight="bold"
                className="text-dense"
                style={{ fontVariant: ['tabular-nums'] }}
            >
                {formatDayHeader(day.date)}
            </Text>

            {day.slots.length === 0 ? (
                <Text className="text-dense text-muted-foreground">
                    {day.diagnostics.warnings[0]?.message ||
                        day.diagnostics.message ||
                        'Brak wolnych godzin w tym dniu.'}
                </Text>
            ) : (
                <View className="flex-row flex-wrap gap-2">
                    {day.slots.map((slot) => {
                        const key = slotKey(day.date, slot.startTime);
                        const isOn = selected.has(key);
                        return (
                            <Pressable
                                key={key}
                                accessibilityRole="checkbox"
                                accessibilityState={{
                                    checked: isOn,
                                    disabled,
                                }}
                                accessibilityLabel={`${slot.startTime} do ${slot.endTime}`}
                                disabled={disabled}
                                onPress={() => onToggle(key)}
                                // Hand-rolled for one reason: a chip shrinks its
                                // label to fit and offers no way through to
                                // `fontVariant`, which a grid of hours needs.
                                className={cn(
                                    'min-h-[44px] justify-center rounded-full border px-4',
                                    isOn
                                        ? 'border-primary bg-primary'
                                        : 'border-border active:bg-muted',
                                    disabled && 'opacity-40',
                                )}
                            >
                                <Text
                                    weight="bold"
                                    className={cn(
                                        'text-dense',
                                        isOn
                                            ? 'text-primary-foreground'
                                            : 'text-foreground',
                                    )}
                                    style={{ fontVariant: ['tabular-nums'] }}
                                >
                                    {slot.startTime}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}
