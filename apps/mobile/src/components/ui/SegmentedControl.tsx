import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { Text } from './Text';

// One choice out of a few, as a single bordered container rather than a row of
// chips: three chips side by side read as three buttons, and nothing said that
// picking one drops the others. Every segment also gets the same label size,
// where a chip shrank a long label to keep it on one line.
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
                            onChange(option.value);
                        }}
                        className={cn(
                            // Each segment takes the width its label needs.
                            // Equal thirds forced the shortest label to occupy
                            // as much room as the longest and wrapped the rest
                            // onto a second line for no reason.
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
