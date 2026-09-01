import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { plural } from '@/lib/plural';
import { useThemeColors } from '@/theme/useThemeColors';

import type { WaitingStudent } from './api';

/**
 * A learner nobody is driving with yet (L26-MOB-C01).
 *
 * The number of days is the whole point of this row, so it stays a badge rather
 * than a line of small print: somebody scanning the queue at a petrol station is
 * deciding which of these to fix today, and the answer is almost always the one
 * that has been waiting longest. This is the badge marking an exception, which
 * is what a badge is for; every row in this list is one.
 *
 * The sentence under it comes from the backend, which already knows whether a
 * proposal is pending, whether a preferred instructor was named, or neither.
 * Rebuilding that on the phone would mean two copies of one rule drifting apart
 * the first time either side changes.
 */
export function WaitingStudentRow({
    student,
    onPress,
    first = false,
    last = false,
}: {
    student: WaitingStudent;
    onPress?: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const days = student.waitingDays;
    const daysLabel = `${days} ${plural(days, 'dzień', 'dni', 'dni')}`;

    const body = (
        <>
            <View className="flex-1 gap-0.5">
                <View className="flex-row items-center gap-2">
                    <Text weight="bold" className="shrink">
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
            </View>

            {onPress && (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </>
    );

    const className = cn(
        'flex-row items-center gap-3 border-b border-border bg-card px-5 py-3',
        first && 'border-t',
        last && 'border-b-0',
    );

    if (!onPress) {
        return (
            <View className={className} accessible>
                {body}
            </View>
        );
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${student.fullName}, czeka ${daysLabel}`}
            onPress={onPress}
            className={cn(className, 'active:bg-muted')}
        >
            {body}
        </Pressable>
    );
}
