import { Badge, NavRow, Text } from '@/components/ui';
import { plural } from '@/lib/plural';

import type { WaitingStudent } from './api';

// The number of days is the whole point of this row, so it stays a badge: somebody
// scanning the queue is deciding which to fix today, and the answer is almost always
// the one waiting longest. The sentence under it comes from the backend.
export function WaitingStudentRow({
    student,
    onPress,
    first = false,
    last = false,
}: {
    student: WaitingStudent;
    onPress: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const days = student.waitingDays;
    const daysLabel = `${days} ${plural(days, 'dzień', 'dni', 'dni')}`;

    return (
        <NavRow
            label={student.fullName}
            /*
             * Two weeks is where waiting stops being a queue and starts being a
             * learner the school is losing, so the badge changes colour rather
             * than growing another line of text.
             */
            badge={
                <Badge variant={days >= 14 ? 'destructive' : 'warning'}>
                    {daysLabel}
                </Badge>
            }
            description={`kat. ${student.category}${student.courseLabel ? ` · ${student.courseLabel}` : ''}`}
            accessibilityLabel={`${student.fullName}, czeka ${daysLabel}`}
            onPress={onPress}
            first={first}
            last={last}
            className="bg-card"
        >
            <Text className="text-dense">{student.waitingForLabel}</Text>
            <Text className="text-caption text-muted-foreground">
                {student.actionHint}
            </Text>
        </NavRow>
    );
}
