import { View } from 'react-native';

import { Text } from './Text';

/**
 * One "label on the left, value on the right" line inside a card.
 *
 * Four screens had written this out identically (L26-HYG-09), which is three
 * chances for the type scale to drift apart. `fallback` covers the one real
 * difference between them: a field the record may simply not carry.
 */
export function DetailRow({
    label,
    value,
    fallback = '',
}: {
    label: string;
    value: string;
    fallback?: string;
}) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-dense text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-dense">
                {value || fallback}
            </Text>
        </View>
    );
}
