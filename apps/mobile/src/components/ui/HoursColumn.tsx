import { View, type TextStyle } from 'react-native';

import { Text } from './Text';

// Clock times are scanned down a column rather than read (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The start over the end, right-aligned so an agenda's times line up down the list.
export function HoursColumn({ start, end }: { start: string; end: string }) {
    return (
        <View className="items-end self-center">
            <Text weight="bold" className="text-dense" style={TABULAR}>
                {start}
            </Text>
            <Text
                className="text-caption text-muted-foreground"
                style={TABULAR}
            >
                {end}
            </Text>
        </View>
    );
}
