import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatDayHeader } from '@/lib/date';

import { type BookableSlot, type BookableSlotDay } from './api';

/**
 * One day of free slots as a wrapping grid of times.
 *
 * A slot is a time, so the button is the time and nothing else - a card per
 * slot would turn a day with eight openings into eight screens of scrolling.
 * The vehicle sits in the accessibility label rather than on the chip: it
 * matters when confirming, not when scanning for an hour that fits.
 */
export function SlotDaySection({
    day,
    onPick,
    disabled,
}: {
    day: BookableSlotDay;
    onPick: (slot: BookableSlot) => void;
    disabled: boolean;
}) {
    if (day.slots.length === 0) return null;

    return (
        <View className="gap-2">
            <Text
                weight="bold"
                className="text-dense uppercase text-muted-foreground"
            >
                {formatDayHeader(day.date)}
            </Text>
            <View className="flex-row flex-wrap gap-2">
                {day.slots.map((slot) => (
                    <Pressable
                        key={slot.bookableSlotUuid}
                        accessibilityRole="button"
                        accessibilityLabel={`${slot.startTime} do ${slot.endTime}, ${slot.vehicleName}`}
                        accessibilityState={{ disabled }}
                        disabled={disabled}
                        onPress={() => onPick(slot)}
                        className="min-h-[44px] justify-center rounded-lg border border-border bg-surface px-4 active:bg-muted"
                    >
                        <Text weight="bold" className="text-dense">
                            {slot.startTime}
                        </Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}
