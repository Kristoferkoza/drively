import { useState } from 'react';
import { Platform, Pressable } from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';

import { toISODate } from '@/lib/date';

import { Field } from './Field';
import { Text } from './Text';

type Mode = 'date' | 'time';

/**
 * A date or time chosen from the platform picker.
 *
 * The value stays the string shape the API speaks (`YYYY-MM-DD` / `HH:MM`), so
 * nothing downstream has to know a picker was involved - and a value typed by
 * an older screen still round-trips.
 *
 * The two platforms disagree about dismissal: Android fires once and closes
 * itself, iOS keeps the spinner mounted until it is taken away. Closing on the
 * Android event and on iOS's `set` is what keeps it from either sticking open
 * or vanishing mid-scroll.
 */
export function DateTimeField({
    label,
    mode,
    value,
    onChange,
    disabled,
    error,
}: {
    label: string;
    mode: Mode;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    error?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <Field label={label} error={error}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${value || 'nie wybrano'}`}
                accessibilityState={{ disabled: !!disabled }}
                disabled={disabled}
                onPress={() => setOpen(true)}
                className="min-h-[44px] justify-center rounded-md border border-input bg-surface px-4 py-3 active:bg-muted"
            >
                <Text
                    className={
                        value ? 'text-base' : 'text-base text-muted-foreground'
                    }
                >
                    {value ||
                        (mode === 'date' ? 'Wybierz datę' : 'Wybierz godzinę')}
                </Text>
            </Pressable>

            {open ? (
                <DateTimePicker
                    mode={mode}
                    value={parse(value, mode)}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(event, picked) => {
                        if (Platform.OS !== 'ios' || event.type === 'set') {
                            setOpen(false);
                        }
                        if (event.type === 'dismissed' || !picked) return;
                        onChange(
                            mode === 'date'
                                ? toISODate(picked)
                                : formatTime(picked),
                        );
                    }}
                />
            ) : null}
        </Field>
    );
}

// An empty or unparseable value opens on now rather than on 1970 - the picker
// has to start somewhere and the epoch is a long scroll away from today.
function parse(value: string, mode: Mode): Date {
    const now = new Date();
    if (!value) return now;

    if (mode === 'date') {
        const [year, month, day] = value.split('-').map(Number);
        if (!year || !month || !day) return now;
        return new Date(year, month - 1, day);
    }

    const [hours, minutes] = value.split(':').map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return now;
    now.setHours(hours, minutes, 0, 0);
    return now;
}

function formatTime(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
