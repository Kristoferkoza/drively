import { Pressable, View } from 'react-native';

import { cn } from '@/lib/cn';

import { HScroll } from './HScroll';
import { Text } from './Text';

// Section navigation inside a screen: a label with a rule under the active one,
// the shape both platforms already use for this. A row of chips read as a
// filter, and a pill above a card looks like a tag on it. Horizontal, because
// the group names are long and there can be six of them.
export function Tabs<T extends string>({
    options,
    value,
    onChange,
    className,
}: {
    /**
     * `spokenLabel` for a tab whose label is a code: "B" is a letter to a
     * screen reader and a licence category to everyone else.
     */
    options: readonly { value: T; label: string; spokenLabel?: string }[];
    value: T;
    onChange: (value: T) => void;
    className?: string;
}) {
    return (
        <View
            accessibilityRole="tablist"
            className={cn('border-b border-border', className)}
        >
            <HScroll contentClassName="gap-1 px-5">
                {options.map((option) => {
                    const selected = option.value === value;
                    return (
                        <Pressable
                            key={option.value}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            accessibilityLabel={
                                option.spokenLabel ?? option.label
                            }
                            onPress={() => {
                                if (selected) return;
                                onChange(option.value);
                            }}
                            className={cn(
                                // The rule sits on the tab, flush with the
                                // container's own border, so the active one
                                // reads as connected to the panel below it.
                                'min-h-[44px] justify-center border-b-2 px-3',
                                selected
                                    ? 'border-primary'
                                    : 'border-transparent active:bg-muted',
                            )}
                        >
                            <Text
                                weight={selected ? 'bold' : 'regular'}
                                className={cn(
                                    'text-dense',
                                    selected
                                        ? 'text-link'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {option.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </HScroll>
        </View>
    );
}
