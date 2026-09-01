import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';
import { feedback } from '@/theme/haptics';

import { Text } from './Text';

/**
 * One choice out of a few, as a single control rather than a row of pills.
 *
 * Three chips side by side read as three buttons: nothing says they are one
 * question, and nothing says picking one drops the others (owner's note,
 * 2026-08-29). A segmented control is one bordered container with dividers, so
 * the group is visibly a group.
 *
 * It also fixes what the chip row did to type. A chip shrank a long label to
 * keep it on one line, so "Zarządzanie" rendered visibly smaller than "Brak"
 * next to it. Here every segment is the same width and every label the same
 * size; a long one wraps onto a second line and all the segments grow together.
 *
 * There is no primitive for a multi-select filter row, because no screen asks
 * for one. If one ever does it is a new component, not a revival of `Chip`:
 * that one is deleted, along with the six touch targets it sized at 38.5 dp.
 */
export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    disabled = false,
    className,
}: {
    options: readonly { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
    disabled?: boolean;
    className?: string;
}) {
    return (
        <View
            accessibilityRole="radiogroup"
            className={cn(
                // `self-start`, so the control is as wide as its options rather
                // than stretching across the screen and padding the gaps.
                'flex-row self-start overflow-hidden rounded-md border border-border',
                disabled && 'opacity-40',
                className,
            )}
        >
            {options.map((option, index) => {
                const selected = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected, disabled }}
                        accessibilityLabel={option.label}
                        disabled={disabled}
                        onPress={() => {
                            if (selected) return;
                            void feedback('select');
                            onChange(option.value);
                        }}
                        className={cn(
                            // Each segment takes the width its label needs.
                            // Equal thirds (the iOS convention) forced "Brak" to
                            // occupy as much room as "Zarządzanie", which pushed
                            // the longer labels onto a second line for no reason
                            // (owner's note, 2026-08-29). `shrink` keeps the
                            // control inside the screen when the labels are long.
                            'min-h-[44px] shrink items-center justify-center px-4 py-2',
                            index > 0 && 'border-l border-border',
                            selected ? 'bg-primary' : 'active:bg-muted',
                        )}
                    >
                        <Text
                            weight="bold"
                            className={cn(
                                'text-center text-caption',
                                selected
                                    ? 'text-primary-foreground'
                                    : 'text-foreground',
                            )}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
