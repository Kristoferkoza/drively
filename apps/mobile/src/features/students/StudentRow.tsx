import { Pressable, View } from 'react-native';

import { Badge, Text, listHairlines } from '@/components/ui';
import { COURSE_STATUS } from '@/features/courses/status';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';

import { type Student } from './api';

// Ninety learners compared on the same two fields are rows: a card each spends the
// screen on padding and gives everybody the same weight. The hours go right, where
// an eye runs down the column, which is also why those digits are tabular.
export function StudentRow({
    student,
    onPress,
    markStatus = true,
    first = false,
}: {
    student: Student;
    onPress: () => void;
    /** False while the roster is narrowed to one status: the tab strip already names it. */
    markStatus?: boolean;
    /** The first row closes the column labels above it with a top hairline. */
    first?: boolean;
}) {
    // A learner's status is the status of their course, so it takes the same word.
    const status = COURSE_STATUS[student.status];
    const { done, required } = student.progress.practice;
    const course = `kat. ${student.category}${
        student.courseLabel ? ` · ${student.courseLabel}` : ''
    }`;

    // Only a learner who is not simply active is marked. Most of a roster is
    // active, and a badge on every row is chrome; the exception is the thing
    // somebody scanning the list is looking for.
    const marked = markStatus && student.status !== 'ACTIVE';

    // Everything the row shows, in reading order, plus the status even when it is
    // not marked: a reader who cannot see the list cannot read a status out of a
    // missing badge, and the number needs naming once the column label is gone.
    const label = [
        `Kursant ${student.fullName}`,
        status.label,
        course,
        `jazdy ${done} z ${required}`,
        student.nextLessonAt
            ? `następna ${formatDateTime(student.nextLessonAt)}`
            : null,
    ]
        .filter(Boolean)
        .join('. ');

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            className="active:bg-muted"
        >
            <View
                className={cn(
                    'gap-0.5 bg-card px-5 py-3',
                    listHairlines({ first }),
                )}
            >
                <View className="flex-row items-center gap-3">
                    <Text weight="bold" numberOfLines={1} className="flex-1">
                        {student.fullName}
                    </Text>
                    {/* The column the reader runs an eye down, so the digits
                        keep one width (DESIGN.md section 5 point 4). */}
                    <Text
                        weight="bold"
                        className="text-dense"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {`${done}/${required}`}
                    </Text>
                </View>

                <View className="flex-row items-center gap-2">
                    <Text
                        numberOfLines={1}
                        className="flex-1 text-dense text-muted-foreground"
                    >
                        {course}
                    </Text>
                    {marked && (
                        <Badge variant={status.variant}>{status.label}</Badge>
                    )}
                </View>

                {student.nextLessonAt ? (
                    <Text
                        className="text-caption text-muted-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {`Następna: ${formatDateTime(student.nextLessonAt)}`}
                    </Text>
                ) : null}
            </View>
        </Pressable>
    );
}
