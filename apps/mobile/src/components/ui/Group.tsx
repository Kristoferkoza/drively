import { type ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/lib/cn';

import { Label, Text } from './Text';

/**
 * A section of data rendered as rows rather than as a card.
 *
 * A card per section gives every section the same weight and spends a
 * screenful of height on padding: the staff screen fit four facts in 2400px
 * that way. A hairline-separated list is what both platforms use natively for
 * this job, and it leaves the one real card on the screen free to mean
 * something.
 *
 * The title is a Label (10px, tracked, uppercase) rather than a Heading, so it
 * stops competing with the name of the object the screen is about.
 */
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
            <Text className="text-dense text-muted-foreground">{label}</Text>
            <View className="flex-row items-center gap-2">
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
                    className={cn('text-dense', danger && 'text-destructive')}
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
