import { Pressable, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { plural } from '@/lib/plural';

import type { WaitingStudent } from './api';

/**
 * A learner nobody is driving with yet (L26-MOB-C01).
 *
 * The number of days is the whole point of this card, so it is a badge rather
 * than a line of small print: somebody scanning the queue at a petrol station
 * is deciding which of these to fix today, and the answer is almost always the
 * one that has been waiting longest.
 *
 * The sentence under it comes from the backend, which already knows whether a
 * proposal is pending, whether a preferred instructor was named, or neither.
 * Rebuilding that on the phone would mean two copies of one rule drifting apart
 * the first time either side changes.
 */
export function WaitingStudentCard({
    student,
    onPress,
}: {
    student: WaitingStudent;
    onPress?: () => void;
}) {
    const days = student.waitingDays;
    const daysLabel = `${days} ${plural(days, 'dzień', 'dni', 'dni')}`;

    const card = (
        <Card className="gap-2">
            <View className="flex-row items-start gap-2">
                <Text weight="bold" className="flex-1">
                    {student.fullName}
                </Text>
                {/*
                 * Two weeks is where waiting stops being a queue and starts
                 * being a learner the school is losing, so the badge changes
                 * colour rather than growing another line of text.
                 */}
                <Badge variant={days >= 14 ? 'destructive' : 'warning'}>
                    {daysLabel}
                </Badge>
            </View>

            <Text className="text-dense text-muted-foreground">
                {`kat. ${student.category}`}
                {student.courseLabel ? ` · ${student.courseLabel}` : ''}
            </Text>

            <Text className="text-dense">{student.waitingForLabel}</Text>

            <Text className="text-caption text-muted-foreground">
                {student.actionHint}
            </Text>
        </Card>
    );

    if (!onPress) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${student.fullName}, czeka ${daysLabel}`}
            onPress={onPress}
        >
            {card}
        </Pressable>
    );
}
