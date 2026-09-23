import { type ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Label, Text } from './Text';

// A hairline-separated list rather than a card per section: a card gives every
// section the same weight and spends a screenful of height on padding. The
// title is a Label so it does not compete with the name of the screen's object.
export function Group({
    title,
    children,
    className,
}: {
    title?: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <View className={cn('mt-5', className)}>
            {title && <Label className="px-5 pb-2">{title}</Label>}
            <View className="border-y border-border bg-card">{children}</View>
        </View>
    );
}

// A list has no Group around it, so its rows paint the hairlines a Group
// would: the top one only above the first, the bottom one on every row but the
// last. One home for the rule, so a row is not the place it gets re-invented.
export function listHairlines({
    first = false,
    last = false,
}: {
    first?: boolean;
    last?: boolean;
}) {
    return cn(
        first && 'border-t border-border',
        !last && 'border-b border-border',
    );
}

export function Row({
    label,
    value,
    hint,
    danger = false,
    last = false,
    testID,
}: {
    label: string;
    value: string;
    hint?: string;
    danger?: boolean;
    last?: boolean;
    testID?: string;
}) {
    return (
        <View
            testID={testID}
            className={cn(
                'flex-row items-center justify-between gap-3 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            {/* The label gives way first: it is the shorter and the more
                predictable of the two, and a value that runs off the edge is
                the one the reader actually came for (a registry number was
                being cut, owner's note 2026-08-29). */}
            <Text className="shrink text-dense text-muted-foreground">
                {label}
            </Text>
            <View className="flex-1 flex-row items-center justify-end gap-2">
                {hint && (
                    <Text
                        className={cn(
                            'text-caption',
                            danger
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {hint}
                    </Text>
                )}
                <Text
                    className={cn(
                        'shrink text-right text-dense',
                        danger && 'text-destructive',
                    )}
                    // Amounts, hours and dates are scanned down a column rather
                    // than read (DESIGN.md §5 point 4).
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {value}
                </Text>
            </View>
        </View>
    );
}
