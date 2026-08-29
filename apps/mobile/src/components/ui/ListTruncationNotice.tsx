import { View } from 'react-native';

import { describeListTruncation } from '@/lib/listPage';

import { Text } from './Text';

/**
 * What a school list says when it is not showing everything (L26-MOB-B02).
 *
 * Rendered as a list footer, so it sits after the last row where someone who
 * scrolled to the end will read it - which is exactly the moment they are
 * deciding whether the person they are looking for is missing or absent.
 */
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
