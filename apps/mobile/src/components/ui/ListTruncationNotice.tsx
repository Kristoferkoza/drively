import { View } from 'react-native';

import { describeListTruncation } from '@/lib/listPage';

import { Text } from './Text';

// Rendered as a list footer, so it sits after the last row, where somebody who
// scrolled to the end is deciding whether a person is missing or absent.
export function ListTruncationNotice({
    shown,
    total,
    nouns,
}: {
    shown: number;
    total: number;
    nouns: { one: string; few: string; many: string };
}) {
    const message = describeListTruncation(shown, total, nouns);
    if (!message) return null;

    return (
        <View className="pt-3">
            <Text className="text-center text-dense text-muted-foreground">
                {message}
            </Text>
        </View>
    );
}
