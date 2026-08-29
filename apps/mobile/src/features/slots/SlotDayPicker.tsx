import { Pressable, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDayHeader } from '@/lib/date';

import { type ProposedDay } from './api';
import { slotKey } from './selection';

/**
 * One day of proposals, each slot a toggle.
 *
 * Selected is the default state, so the chips read as "these will be published"
 * and tapping removes one. A day that proposed nothing shows the backend's own
 * reason rather than disappearing - an instructor wondering why Thursday is
 * missing needs the sentence, not an absence.
 */
export function SlotDayPicker({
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
                className="text-dense uppercase text-muted-foreground"
            >
                {formatDayHeader(day.date)}
            </Text>

            {day.slots.length === 0 ? (
                <Card>
                    <Text className="text-dense text-muted-foreground">
                        {day.diagnostics.warnings[0]?.message ||
                            day.diagnostics.message ||
                            'Brak wolnych godzin w tym dniu.'}
                    </Text>
                </Card>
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
                                className={cn(
                                    'min-h-[44px] justify-center rounded-lg border px-4',
                                    isOn
                                        ? 'border-primary bg-primary'
                                        : 'border-border bg-surface active:bg-muted',
                                )}
                            >
                                <Text
                                    weight="bold"
                                    className={cn(
                                        'text-dense',
                                        isOn
                                            ? 'text-primary-foreground'
                                            : 'text-muted-foreground',
                                    )}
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
